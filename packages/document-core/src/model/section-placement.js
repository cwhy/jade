// SPDX-License-Identifier: MPL-2.0
// A section's display order is independent of its retained source grammar.
import { conversionLayout, members, windowFor } from "./text-conversion.js";
import { placedConversionLedger } from "./conversion-placement.js";
import { treeParent } from "./tree.js";
const records = (s) => s.nodes[s.root].sectionMoves || [];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const fail = (m) => {
  throw Error("Section movement: " + m);
};
export function sectionRetainsGroup(state, group) {
  return records(state).some((e) => e.active && e.group === group);
}
function itemOf(state, id) {
  for (let n = state.nodes[id]; n; n = treeParent(state, n.id))
    if (n.type === "list_item") return n.id;
  return null;
}
function endpoints(state, part, retained = false) {
  if (
    !part ||
    Object.keys(part).sort().join(",") !== "nodes,windows" ||
    !Array.isArray(part.nodes) ||
    !Array.isArray(part.windows) ||
    (!part.nodes.length && !part.windows.length)
  )
    fail("invalid section source");
  if (
    part.nodes.some(
      (id) => typeof id !== "string" || state.nodes[id]?.type !== "image",
    )
  )
    fail("invalid section object");
  for (const w of part.windows)
    if (
      !w ||
      Object.keys(w).sort().join(",") !== "left,right,source" ||
      typeof w.source !== "string" ||
      ![w.left, w.right].every((x) => x === null || typeof x === "string")
    )
      fail("invalid section extent");
  for (const w of part.windows) {
    if (!state.nodes[w.source]?.text) fail("missing retained text source");
    const family = Object.values(state.listFamilies).find(
      (f) => f.source === w.source,
    );
    for (const cut of [w.left, w.right])
      if (cut !== null && !family?.cuts[cut])
        fail("unknown retained section cut");
  }
  const ids = [
    ...part.nodes,
    ...part.windows.flatMap((w) => (retained ? [w.source] : members(state, w))),
  ];
  if (new Set(ids).size !== ids.length) fail("duplicate section source");
  return ids;
}
function descriptor(state, g) {
  const windows = [];
  for (const id of g.blocks) {
    if (!state.nodes[id].text) continue;
    const w = windowFor(state, id),
      last = windows.at(-1);
    if (last && last.source === w.source && last.right === w.left)
      last.right = w.right;
    else windows.push(w);
  }
  return { nodes: g.blocks.filter((id) => !state.nodes[id].text), windows };
}
function owner(state, group, item, parent) {
  const roots = placedConversionLedger(state).filter(
    (e) => e.listGroup === group && e.numbering,
  );
  if (
    roots.length !== 1 ||
    roots[0].numbering.length !== 1 ||
    roots[0].numbering[0].item !== item ||
    roots[0].parent !== parent
  )
    fail("select one retained rich item");
  if (
    treeParent(state, item)?.id !== roots[0].scope &&
    !(state.nodes[item]?.structureDeletedBy && !state.nodes[item].live)
  )
    fail("item left its conversion scope");
  return roots[0];
}
function syntax(state, intent) {
  if (
    !intent ||
    Object.keys(intent).sort().join(",") !==
      "direction,group,item,kind,parent,section,target" ||
    intent.kind !== "sectionMove" ||
    !["up", "down"].includes(intent.direction) ||
    typeof intent.parent !== "string" ||
    typeof intent.group !== "string" ||
    typeof intent.item !== "string" ||
    !["doc", "cell"].includes(state.nodes[intent.parent]?.type)
  )
    fail("invalid movement");
}
function shape(state, intent) {
  syntax(state, intent);
  const root = owner(state, intent.group, intent.item, intent.parent),
    selected = endpoints(state, intent.section),
    target = endpoints(state, intent.target);
  // An offline list Enter can create another physical item from the same
  // captured source family. Membership follows those original source windows,
  // not the current wrapper ID of each resulting paragraph.
  const originals = placedConversionLedger(state).filter(
    (e) => e.listGroup === intent.group && !e.basis && !e.bases,
  );
  const owned = new Set(
    originals.flatMap((e) => e.windows.flatMap((w) => members(state, w))),
  );
  const items = new Set([...owned].map((id) => itemOf(state, id)));
  if (
    selected.some((id) => target.includes(id)) ||
    selected.some((id) =>
      state.nodes[id]?.type === "image"
        ? !items.has(itemOf(state, id)) &&
          !(state.nodes[id].structureDeletedBy && !state.nodes[id].live)
        : !owned.has(id),
    )
  )
    fail("section left its captured item");
  return { root, selected, target };
}
export function captureSectionMove(state, parent, block, direction) {
  const layout = conversionLayout(state, parent),
    at = layout.findIndex((g) => g.id === block),
    g = layout[at],
    other = layout[at + (direction === "up" ? -1 : 1)];
  if (
    !g ||
    !other ||
    !["code", "paragraph", "image"].includes(g.type) ||
    !["code", "paragraph", "image"].includes(other.type)
  )
    fail("choose a section and adjacent destination");
  const ledger = placedConversionLedger(state),
    root = ledger.find(
      (e) =>
        e.numbering?.length === 1 &&
        e.parent === parent &&
        (e.active || sectionRetainsGroup(state, e.listGroup)) &&
        ledger
          .filter((p) => p.listGroup === e.listGroup && !p.basis && !p.bases)
          .some((p) =>
            p.windows.some((w) =>
              members(state, w).some((id) =>
                g.type === "image"
                  ? itemOf(state, id) === itemOf(state, g.id)
                  : id === g.blocks[0],
              ),
            ),
          ),
    );
  const item = root?.numbering[0].item;
  if (!root) fail("choose a converted rich item");
  const intent = {
    kind: "sectionMove",
    parent,
    group: root.listGroup,
    item,
    section: descriptor(state, g),
    target: descriptor(state, other),
    direction,
  };
  validateSectionMove(state, intent);
  return intent;
}
export function validateSectionMove(state, intent) {
  const { selected, target } = shape(state, intent),
    layout = conversionLayout(state, intent.parent),
    at = layout.findIndex((g) => same(g.blocks, selected)),
    to = layout.findIndex((g) => same(g.blocks, target));
  if (at < 0 || to !== at + (intent.direction === "up" ? -1 : 1))
    fail("section order changed; review the move again");
}
export function projectSectionMoves(
  state,
  parent,
  children,
  afterMove = (result) => result,
) {
  let result = [...children];
  for (const e of records(state).filter((e) => e.parent === parent)) {
    if (e.active) {
      const selected = endpoints(state, e.section),
        target = endpoints(state, e.target);
      // Missing retired sources suspend only this movement, not later births.
      if ([...selected, ...target].every((id) => result.includes(id))) {
        const chosen = result.filter((id) => selected.includes(id));
        result = result.filter((id) => !selected.includes(id));
        const indices = target.map((id) => result.indexOf(id)),
          at =
            e.direction === "up"
              ? Math.min(...indices)
              : Math.max(...indices) + 1;
        result.splice(at, 0, ...chosen);
      }
    }
    result = afterMove(result, e.id);
  }
  return result;
}
export function validateSectionMoves(state) {
  const seen = new Set();
  for (const e of records(state)) {
    if (
      !e ||
      typeof e.id !== "string" ||
      seen.has(e.id) ||
      typeof e.active !== "boolean"
    )
      fail("invalid retained movement");
    seen.add(e.id);
    const { id, active, ...intent } = e;
    syntax(state, intent);
    if (active) shape(state, intent);
    else {
      endpoints(state, e.section, true);
      endpoints(state, e.target, true);
    }
  }
}
export function executeSectionMove(
  state,
  intent,
  action,
  { write, execute, fail: reject = fail },
) {
  const prior = records(state),
    adding = intent.kind === "sectionMove",
    old = prior.find((e) => e.id === (adding ? action : intent.target));
  if (adding ? !!old : !old) fail("missing or reused movement");
  if (adding) validateSectionMove(state, intent);
  else if (
    [...endpoints(state, old.section), ...endpoints(state, old.target)].some(
      (id) => !state.nodes[id]?.live,
    )
  )
    throw reject("Restore removed sections before retrying move Undo");
  const inverses = [];
  if (adding)
    for (const [i, w] of [
      ...intent.section.windows,
      ...intent.target.windows,
    ].entries())
      for (const [side, cut] of [
        ["left", w.left],
        ["right", w.right],
      ])
        if (cut !== null) {
          const family = Object.values(state.listFamilies).find(
            (f) => f.source === w.source,
          );
          inverses.push(
            execute(
              { kind: "listHold", family: family.id, boundary: cut },
              `${action}:hold:${i}:${side}`,
            ),
          );
        }
  write("nodes")[state.root] = {
    ...state.nodes[state.root],
    sectionMoves: adding
      ? [...prior, { ...structuredClone(intent), id: action, active: true }]
      : prior.map((e) =>
          e.id === intent.target ? { ...e, active: intent.active } : e,
        ),
  };
  const inverse = {
    kind: "sectionMoveActive",
    target: adding ? action : intent.target,
    active: adding ? false : old.active,
  };
  return inverses.length
    ? { kind: "batch", intents: [inverse, ...inverses.reverse()] }
    : inverse;
}
