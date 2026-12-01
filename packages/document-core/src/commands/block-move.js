// SPDX-License-Identifier: MPL-2.0
// Same-container movement addresses sibling identities. It never reconstructs
// content, or widens a visible code selection to its unselected attachments.
import { resolveBlockRange, captureBlockRange } from "../selection/blocks.js";
import { treeParent } from "../model/tree.js";
import { apply } from "../model/engine.js";
import { ReviewRequired } from "../selection/range.js";
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function ownedRoots(state, range) {
  if (range.version === 1) return range.blocks;
  const selected = new Set(range.sources),
    roots = new Set(range.sources);
  for (const id of range.sources) {
    let parent = treeParent(state, id);
    while (
      parent?.type === "list_item" &&
      parent.children.every((child) => selected.has(child))
    ) {
      parent.children.forEach((child) => roots.delete(child));
      selected.add(parent.id);
      roots.add(parent.id);
      parent = treeParent(state, parent.id);
    }
  }
  return [...roots];
}
export function previewBlockMove(state, selection) {
  const range = resolveBlockRange(state, selection),
    roots = ownedRoots(state, range),
    parent = treeParent(state, roots[0]);
  if (!parent || roots.some((id) => treeParent(state, id)?.id !== parent.id))
    throw new ReviewRequired(
      "These sources cannot move as one sibling block yet",
    );
  // A projected text section under a rich item is visibly outside that list.
  // Reordering its stored paragraph would move it past unselected attachments.
  if (range.version === 2 && parent.type === "list_item")
    throw new ReviewRequired(
      "This converted section cannot move independently yet",
    );
  if (
    !["doc", "cell", "list_item", "ordered_list", "bullet_list"].includes(
      parent.type,
    )
  )
    throw new ReviewRequired("Choose a block inside one editable container");
  const ordered = parent.children.filter((id) => roots.includes(id)),
    first = parent.children.indexOf(ordered[0]),
    last = parent.children.indexOf(ordered.at(-1));
  if (last - first + 1 !== ordered.length)
    throw new ReviewRequired("Select contiguous sibling blocks");
  // Preserve the required leading prose paragraph of a rich item.
  const up =
    first > 0 &&
    !(
      parent.type === "list_item" &&
      first === 1 &&
      state.nodes[ordered[0]].type !== "paragraph"
    );
  const down =
    last < parent.children.length - 1 &&
    !(
      parent.type === "list_item" &&
      first === 0 &&
      state.nodes[parent.children[last + 1]].type !== "paragraph"
    );
  return {
    range,
    parent: parent.id,
    roots: ordered,
    order: [...parent.children],
    placements: ordered.map((id) => state.nodes[id].placement ?? null),
    up,
    down,
  };
}
export function planBlockMove(
  state,
  selection,
  op,
  { preview = previewBlockMove(state, selection), direction } = {},
) {
  if (!["up", "down"].includes(direction))
    throw new ReviewRequired("Choose Move up or Move down");
  const now = previewBlockMove(state, selection);
  if (!same(now, preview))
    throw new ReviewRequired("Block order changed; reopen the move controls");
  if (!now[direction]) return { intent: null, state, selection: now.range };
  const first = now.order.indexOf(now.roots[0]),
    last = now.order.indexOf(now.roots.at(-1));
  const before =
    direction === "up" ? now.order[first - 1] : (now.order[last + 2] ?? null);
  const intent = {
    kind: "batch",
    intents: now.roots.map((node, i) => ({
      kind: "treePlace",
      node,
      from: now.parent,
      parent: now.parent,
      before,
      expected: now.placements[i],
    })),
  };
  const next = apply(state, { ...op, intent });
  return {
    intent,
    state: next,
    selection: captureBlockRange(next, now.range.anchor, now.range.focus),
  };
}
