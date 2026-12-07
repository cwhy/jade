// SPDX-License-Identifier: MPL-2.0
import type { BlockId, ReplicaId } from "../types/text.js";
import type { CellNode } from "./cell-state.js";
import type { RetainedForestHost } from "./retained-forest-state.js";
import type {
  BlockDeletionState,
  BlockDeletionReadPort,
  PreparedBlockDeletion,
  PreparedBlockDeleteIntent,
  BlockDeletionInverse,
  BlockReplacement,
} from "./block-deletion-state.js";
import { expandedBlockDeletion } from "./block-deletion-query.js";
import { storedCellNode, storedCellReplica } from "./cell-state.js";
import { createReplica } from "../text/pieces.js";
const clone = <T>(value: T): T => structuredClone(value);
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
const lists = new Set<string>(["ordered_list", "bullet_list"]);
function container(state: BlockDeletionState, id: BlockId) {
  const node = storedCellNode(state, id);
  if (!node.children) throw Error("Deletion parent is unavailable");
  return node;
}
export function executeBlockDelete<S extends BlockDeletionState>(
  state: S,
  intent: PreparedBlockDeleteIntent,
  action: string,
  { write, remember, fail }: RetainedForestHost,
  port: BlockDeletionReadPort<S>,
): BlockDeletionInverse {
  function retire(nodes: readonly CellNode[]): void {
    const ids = new Set(nodes.map((node) => node.id));
    for (const original of nodes) {
      const node = storedCellNode(state, original.id);
      write("nodes")[node.id] = {
        ...node,
        live: false,
        retiredBy: action,
        structureDeletedBy: action,
      };
      if (node.text)
        write("replicas")[node.text] = {
          ...storedCellReplica(state, node.text),
          retired: true,
        };
    }
    for (const [id, boundary] of Object.entries(state.boundaries))
      if (ids.has(boundary.block))
        write("boundaries")[id] = { ...boundary, retiredBy: action };
  }
  function remove(prepared: PreparedBlockDeletion): BlockDeletionInverse {
    const plan = expandedBlockDeletion(state, prepared, port),
      { range, witness, ids } = plan,
      locations = plan.locations || [plan.location],
      selected = new Set(ids);
    const nodes = ids.map((id) => clone(storedCellNode(state, id))),
      texts = nodes.flatMap((node) =>
        node.text ? [clone(storedCellReplica(state, node.text))] : [],
      );
    const joins = Object.values(state.listJoins)
      .filter((join) => selected.has(join.right))
      .map(clone);
    const placeholders: (BlockReplacement | null)[] = [];
    for (const [index, location] of locations.entries()) {
      const parent = container(state, location.parent),
        remaining = parent.children.filter(
          (id) => !location.roots.includes(id),
        );
      let placeholder: BlockReplacement | null = null;
      const needs =
        !remaining.length ||
        (parent.type === "list_item" &&
          storedCellNode(state, remaining[0]!).type !== "paragraph");
      if (needs) {
        if (lists.has(parent.type)) throw fail("Cannot leave an empty list");
        const id = (action +
            ":block-replacement" +
            (index ? ":" + index : "")) as BlockId,
          text = (id + ":text") as ReplicaId;
        if (state.nodes[id] || state.replicas[text])
          throw fail("Replacement identity reused");
        const node = { id, type: "paragraph" as const, live: true, text },
          replica = createReplica(text, id, [], action);
        write("nodes")[id] = node;
        write("replicas")[text] = replica;
        remember(text + ":empty", id, 0);
        remaining.unshift(id);
        placeholder = { node: clone(node), replica: clone(replica) };
      }
      write("nodes")[parent.id] = { ...parent, children: remaining };
      placeholders.push(placeholder);
    }
    retire(nodes);
    for (const join of joins) {
      const current = state.listJoins[join.id];
      if (!current) throw fail("Retained join changed");
      write("listJoins")[join.id] = { ...current, suspendedBy: action };
    }
    return {
      kind: "blockDeletionActive",
      active: false,
      expected: action,
      record: {
        original: prepared.original,
        range,
        witness,
        locations,
        nodes,
        texts,
        joins,
      },
      placeholders,
    };
  }
  if (intent.kind === "deleteBlocks") return remove(intent.prepared);
  if (intent.kind !== "blockDeletionActive")
    throw fail("Unknown block lifecycle");
  const record = intent.record;
  if (intent.active) return remove(intent.prepared);
  const locations = record.locations || [record.location];
  for (const location of locations)
    if (!state.nodes[location.parent]?.live)
      throw fail("Restore the parent before undoing block deletion");
  for (const node of record.nodes)
    if (
      !same(state.nodes[node.id], {
        ...node,
        live: false,
        retiredBy: intent.expected,
        structureDeletedBy: intent.expected,
      })
    )
      throw fail("Retained block lifecycle changed");
  for (const text of record.texts)
    if (!same(state.replicas[text.id], { ...text, retired: true }))
      throw fail("Retained block text changed");
  for (const join of record.joins)
    if (
      !same(state.listJoins[join.id], { ...join, suspendedBy: intent.expected })
    )
      throw fail("Retained join changed");
  for (const [index, location] of locations.entries()) {
    const parent = container(state, location.parent);
    let children = [...parent.children],
      slot: number | undefined;
    const placeholder = (intent.placeholders || [intent.placeholder])[index],
      p = placeholder && state.nodes[placeholder.node.id];
    if (placeholder && p?.live && children.includes(p.id)) {
      slot = children.indexOf(p.id);
      const referenced = Object.values(state.creations).some(
        (creation) =>
          creation.boundary?.anchor === p.id ||
          creation.boundary?.sourceEdge?.source === p.id,
      );
      if (
        same(p, placeholder.node) &&
        same(
          p.text ? state.replicas[p.text] : undefined,
          placeholder.replica,
        ) &&
        !referenced
      ) {
        children.splice(slot, 1);
        retire([p]);
      }
    }
    if (slot === undefined) {
      const right =
          location.next === null ? -1 : children.indexOf(location.next),
        left =
          location.previous === null ? -1 : children.indexOf(location.previous);
      if (right >= 0) slot = right;
      else if (left >= 0) slot = left + 1;
      else if (!children.length) slot = 0;
      else throw fail("Deletion gap changed; review restoration");
    }
    children.splice(slot, 0, ...location.roots);
    write("nodes")[parent.id] = { ...parent, children };
  }
  for (const node of record.nodes) write("nodes")[node.id] = clone(node);
  for (const text of record.texts) write("replicas")[text.id] = clone(text);
  const restored = new Set(record.nodes.map((node) => node.id));
  for (const [id, boundary] of Object.entries(state.boundaries))
    if (restored.has(boundary.block)) {
      const next = { ...boundary };
      delete next.retiredBy;
      write("boundaries")[id] = next;
    }
  for (const join of record.joins) write("listJoins")[join.id] = clone(join);
  return { kind: "blockDeletionActive", active: true, record };
}
