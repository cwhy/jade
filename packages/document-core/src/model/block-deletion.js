// SPDX-License-Identifier: MPL-2.0
// Whole-block deletion owns a retained forest, never a snapshot of its parent.
// Independent siblings are neither deleted nor overwritten by restoration.
import { captureBlockRange, resolveBlockRange } from "../selection/blocks.js";
import { treeParent, withTreeParents } from "./tree.js";
import { forestContentWitness } from "./cell-clear.js";
import { documentView } from "../document/read.js";
import { createReplica } from "../text/pieces.js";
const clone = (x) => structuredClone(x),
  same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const lists = new Set(["ordered_list", "bullet_list"]);
function collect(state, roots) {
  const ids = [],
    seen = new Set();
  function visit(id) {
    const n = state.nodes[id];
    if (!n?.live || seen.has(id)) throw Error("Block content is unavailable");
    seen.add(id);
    ids.push(id);
    for (const child of n.children || []) visit(child);
  }
  roots.forEach(visit);
  return ids;
}
export function blockDeletionPlan(state, selection) {
  return withTreeParents(state, () =>
    blockDeletionWithParents(state, selection),
  );
}
function blockDeletionWithParents(state, selection) {
  const range = resolveBlockRange(state, selection);
  let roots = range.blocks,
    parent = state.nodes[range.parent];
  // Removing every item also removes its empty list wrapper.
  while (lists.has(parent.type) && same(roots, parent.children)) {
    roots = [parent.id];
    parent = treeParent(state, parent.id);
  }
  if (
    !parent ||
    !["doc", "cell", "list_item", "ordered_list", "bullet_list"].includes(
      parent.type,
    )
  )
    throw Error("Choose blocks in one editable container");
  const ids = collect(state, roots),
    selected = new Set(ids),
    view = documentView(state);
  // A displayed text block may combine several physical sources. Never remove
  // an unselected contribution just because it shares a displayed paragraph.
  for (const id of ids) {
    const n = state.nodes[id];
    if (!n.text) continue;
    const visible = view.sourceId(id);
    if (!visible) throw Error("Selected text has no visible block");
    if (view.group(visible).blocks.some((b) => !selected.has(b)))
      throw Error("Select the complete joined block before deleting");
  }
  const at = parent.children.indexOf(roots[0]);
  const location = {
    parent: parent.id,
    roots,
    previous: parent.children[at - 1] ?? null,
    next: parent.children[at + roots.length] ?? null,
  };
  const content = forestContentWitness(state, ids);
  const presentation = {};
  for (const id of ids) {
    const n = state.nodes[id];
    if (n.text) {
      const visible = view.sourceId(id);
      const effective = view.node(visible),
        group = view.group(visible);
      presentation[visible] = {
        type: effective.type,
        language: effective.language ?? null,
        codeLanguages: effective.codeLanguages ?? null,
        blocks: group.blocks,
        boundaries: group.boundaries,
      };
    }
  }
  const ancestry = [];
  for (let n = parent; n; n = treeParent(state, n.id))
    ancestry.push([n.id, n.placement ?? null]);
  return {
    range,
    location,
    ids,
    witness: {
      ...content,
      ancestry,
      placements: ids.map((id) => [id, state.nodes[id].placement ?? null]),
      presentation,
    },
  };
}
export function validateBlockDelete(state, intent) {
  const plan = blockDeletionPlan(state, intent.range);
  if (!same(plan.witness, intent.witness))
    throw Error("Selected block content changed; review deletion again");
  return plan;
}
// Resolve the visible target before reversible joins expand. The prepared value
// is transient admission state, never accepted from a client or persisted.
export function prepareBlockDeleteIntent(state, intent) {
  if (intent.kind === "batch")
    return {
      ...intent,
      intents: intent.intents.map((i) => prepareBlockDeleteIntent(state, i)),
    };
  if (
    intent.kind !== "deleteBlocks" &&
    !(intent.kind === "blockDeletionActive" && intent.active)
  )
    return intent;
  const original =
    intent.kind === "deleteBlocks"
      ? { range: intent.range, witness: intent.witness }
      : intent.record.original;
  const plan = validateBlockDelete(state, original),
    owned = new Set(plan.ids);
  for (const projection of [...state.joinProjection].reverse()) {
    const join = state.listJoins[projection.boundary],
      marker = state.boundaries["projection-cut:" + join.id];
    if (owned.has(marker?.block)) owned.add(join.right);
  }
  return {
    ...intent,
    prepared: { original, location: plan.location, owned: [...owned] },
  };
}
function expandedPlan(state, prepared) {
  return withTreeParents(state, () => expandedWithParents(state, prepared));
}
function expandedWithParents(state, prepared) {
  const owned = new Set(prepared.owned),
    parent = state.nodes[prepared.location.parent],
    roots = new Set(prepared.location.roots);
  // Every newly exposed right source must be covered without acquiring an
  // unselected attachment. A mixed subtree requires a separately qualified edit.
  const leafCache = new Map();
  const leaves = (id) => {
    if (leafCache.has(id)) return leafCache.get(id);
    const n = state.nodes[id],
      result =
        n.text || n.type === "image"
          ? [id]
          : (n.children || []).flatMap(leaves);
    leafCache.set(id, result);
    return result;
  };
  const checkedRoots = new Set();
  for (const id of owned) {
    let n = state.nodes[id];
    if (!n?.live || (!n.text && n.type !== "image")) continue;
    while (n && treeParent(state, n.id)?.id !== parent.id)
      n = treeParent(state, n.id);
    if (n && checkedRoots.has(n.id)) continue;
    if (!n || leaves(n.id).some((leaf) => !owned.has(leaf)))
      throw Error(
        "Joined block crosses an unselected subtree; select its complete container",
      );
    checkedRoots.add(n.id);
    roots.add(n.id);
  }
  const ordered = parent.children.filter((id) => roots.has(id));
  if (!ordered.length) throw Error("Deletion sources are unavailable");
  const range = captureBlockRange(state, ordered[0], ordered.at(-1));
  if (!same(range.blocks, ordered))
    throw Error("Joined deletion would cross unselected blocks");
  return blockDeletionPlan(state, range);
}
export function executeBlockDelete(
  state,
  intent,
  action,
  { write, remember, fail },
) {
  const set = (id, patch) =>
    (write("nodes")[id] = { ...state.nodes[id], ...patch });
  function retire(nodes) {
    const ids = new Set(nodes.map((n) => n.id));
    for (const original of nodes) {
      const n = state.nodes[original.id];
      set(n.id, { live: false, retiredBy: action, structureDeletedBy: action });
      if (n.text)
        write("replicas")[n.text] = {
          ...state.replicas[n.text],
          retired: true,
        };
    }
    for (const [id, b] of Object.entries(state.boundaries))
      if (ids.has(b.block))
        write("boundaries")[id] = { ...b, retiredBy: action };
  }
  function remove(prepared) {
    const plan = expandedPlan(state, prepared),
      { range, witness } = plan,
      { location, ids } = plan,
      parent = state.nodes[location.parent],
      selected = new Set(ids);
    const nodes = ids.map((id) => clone(state.nodes[id])),
      texts = nodes
        .filter((n) => n.text)
        .map((n) => clone(state.replicas[n.text]));
    const joins = Object.values(state.listJoins)
      .filter((j) => selected.has(j.right))
      .map(clone);
    const remaining = parent.children.filter(
      (id) => !location.roots.includes(id),
    );
    // Keep the grammar valid, and supply a caret when the container is empty.
    let placeholder = null;
    const needs =
      !remaining.length ||
      (parent.type === "list_item" &&
        state.nodes[remaining[0]].type !== "paragraph");
    if (needs) {
      if (lists.has(parent.type)) throw fail("Cannot leave an empty list");
      const id = action + ":block-replacement",
        text = id + ":text";
      if (state.nodes[id] || state.replicas[text])
        throw fail("Replacement identity reused");
      write("nodes")[id] = { id, type: "paragraph", live: true, text };
      write("replicas")[text] = createReplica(text, id, [], action);
      remember(text + ":empty", id, 0);
      remaining.unshift(id);
      placeholder = {
        node: clone(state.nodes[id]),
        replica: clone(state.replicas[text]),
      };
    }
    retire(nodes);
    for (const j of joins)
      write("listJoins")[j.id] = {
        ...state.listJoins[j.id],
        suspendedBy: action,
      };
    set(parent.id, { children: remaining });
    return {
      kind: "blockDeletionActive",
      active: false,
      expected: action,
      record: {
        original: prepared.original,
        range,
        witness,
        location,
        nodes,
        texts,
        joins,
      },
      placeholder,
    };
  }
  if (intent.kind === "deleteBlocks") return remove(intent.prepared);
  if (intent.kind !== "blockDeletionActive")
    throw fail("Unknown block lifecycle");
  const r = intent.record;
  if (intent.active) return remove(intent.prepared);
  const parent = state.nodes[r.location.parent];
  if (!parent?.live)
    throw fail("Restore the parent before undoing block deletion");
  for (const n of r.nodes)
    if (
      !same(state.nodes[n.id], {
        ...n,
        live: false,
        retiredBy: intent.expected,
        structureDeletedBy: intent.expected,
      })
    )
      throw fail("Retained block lifecycle changed");
  for (const t of r.texts)
    if (!same(state.replicas[t.id], { ...t, retired: true }))
      throw fail("Retained block text changed");
  for (const j of r.joins)
    if (!same(state.listJoins[j.id], { ...j, suspendedBy: intent.expected }))
      throw fail("Retained join changed");
  let children = [...parent.children],
    slot;
  const placeholder = intent.placeholder,
    p = placeholder && state.nodes[placeholder.node.id];
  if (p?.live && children.includes(p.id)) {
    slot = children.indexOf(p.id);
    // A peer's new paragraph/text remains alongside the restored source.
    const referenced = Object.values(state.creations).some(
      (c) =>
        c.boundary?.anchor === p.id || c.boundary?.sourceEdge?.source === p.id,
    );
    if (
      same(p, placeholder.node) &&
      same(state.replicas[p.text], placeholder.replica) &&
      !referenced
    ) {
      children.splice(slot, 1);
      retire([p]);
    }
  }
  if (slot === undefined) {
    const right = children.indexOf(r.location.next),
      left = children.indexOf(r.location.previous);
    if (right >= 0) slot = right;
    else if (left >= 0) slot = left + 1;
    else if (!children.length) slot = 0;
    else throw fail("Deletion gap changed; review restoration");
  }
  for (const n of r.nodes) write("nodes")[n.id] = clone(n);
  for (const t of r.texts) write("replicas")[t.id] = clone(t);
  const restored = new Set(r.nodes.map((n) => n.id));
  for (const [id, b] of Object.entries(state.boundaries))
    if (restored.has(b.block)) {
      const next = { ...b };
      delete next.retiredBy;
      write("boundaries")[id] = next;
    }
  for (const j of r.joins) write("listJoins")[j.id] = clone(j);
  children.splice(slot, 0, ...r.location.roots);
  set(parent.id, { children });
  return { kind: "blockDeletionActive", active: true, record: r };
}
