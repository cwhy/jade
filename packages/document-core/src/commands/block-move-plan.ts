// SPDX-License-Identifier: MPL-2.0
import { isNonEmpty } from "../collections/non-empty.js";
import {
  resolveBlockRange,
  captureBlockRange,
} from "../selection/block-query.js";
import { treeParent } from "../model/tree.js";
import { ReviewRequired } from "../selection/text-query.js";
import type { BlockId } from "../types/text.js";
import type {
  DocumentTopology,
  BlockSelectionView,
} from "../types/document.js";
import type { BlockSelection } from "../types/selection.js";
import type { NonEmpty } from "../types/content.js";
import type {
  MoveDirection,
  BlockMoveCommand,
  SectionMoveCommand,
  BlockMovePreview,
  BlockMovePlan,
} from "../types/movement.js";
type State = DocumentTopology & { readonly epoch: number };
export interface BlockMoveReadPort<S extends State> {
  view(state: S): BlockSelectionView;
  captureSectionMove(
    state: S,
    parent: BlockId,
    block: BlockId,
    direction: MoveDirection,
  ): SectionMoveCommand;
}
export interface BlockMovePlanPort<S extends State>
  extends BlockMoveReadPort<S> {
  apply(state: S, intent: BlockMoveCommand): S;
}
function nonEmpty<T>(values: readonly T[]): NonEmpty<T> {
  if (!isNonEmpty(values))
    throw new ReviewRequired("Selected blocks are unavailable");
  return values;
}
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
function ownedRoots(state: State, range: BlockSelection) {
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
  return nonEmpty([...roots]);
}
export function previewBlockMove<S extends State>(
  state: S,
  selection: BlockSelection,
  port: BlockMoveReadPort<S>,
): BlockMovePreview {
  const view = port.view(state);
  const range = resolveBlockRange(state, view, selection),
    roots = ownedRoots(state, range),
    parent = treeParent(state, roots[0]);
  const siblings =
    parent && roots.every((id) => treeParent(state, id)?.id === parent.id);
  const visibleParent =
    range.blocks.length === 1 && state.nodes[range.anchor]?.type === "image"
      ? view.parent(range.anchor)
      : null;
  const projectedImage = visibleParent && visibleParent.id !== parent?.id;
  // Projected sections are visibly outside their retained source list.
  // Reordering its stored paragraph would move it past unselected attachments.
  if (
    projectedImage ||
    (range.version === 2 && (!siblings || parent?.type === "list_item"))
  ) {
    if (range.blocks.length !== 1)
      throw new ReviewRequired("Choose one converted section to move");
    const sectionParent = projectedImage ? visibleParent.id : range.parent;
    const moves: Record<MoveDirection, SectionMoveCommand | null> = {
      up: null,
      down: null,
    };
    for (const direction of ["up", "down"] as const) {
      try {
        moves[direction] = port.captureSectionMove(
          state,
          sectionParent,
          range.anchor,
          direction,
        );
      } catch (error) {
        if (
          !(error instanceof Error) ||
          !error.message.startsWith("Section movement:")
        )
          throw error;
        moves[direction] = null;
      }
    }
    return {
      kind: "section",
      range,
      parent: sectionParent,
      moves,
      up: !!moves.up,
      down: !!moves.down,
    };
  }
  if (!siblings || !parent)
    throw new ReviewRequired(
      "These sources cannot move as one sibling block yet",
    );
  if (
    !["doc", "cell", "list_item", "ordered_list", "bullet_list"].includes(
      parent.type,
    )
  )
    throw new ReviewRequired("Choose a block inside one editable container");
  const ordered = nonEmpty(parent.children.filter((id) => roots.includes(id))),
    first = parent.children.indexOf(ordered[0]),
    last = parent.children.indexOf(ordered.at(-1)!);
  if (last - first + 1 !== ordered.length)
    throw new ReviewRequired("Select contiguous sibling blocks");
  // Preserve the required leading prose paragraph of a rich item.
  const up =
    first > 0 &&
    !(
      parent.type === "list_item" &&
      first === 1 &&
      state.nodes[ordered[0]]!.type !== "paragraph"
    );
  const down =
    last < parent.children.length - 1 &&
    !(
      parent.type === "list_item" &&
      first === 0 &&
      state.nodes[parent.children[last + 1]!]!.type !== "paragraph"
    );
  return {
    range,
    parent: parent.id,
    roots: ordered,
    order: [...parent.children],
    placements: ordered.map((id) => state.nodes[id]!.placement ?? null),
    up,
    down,
  };
}
export function planBlockMove<S extends State>(
  state: S,
  selection: BlockSelection,
  port: BlockMovePlanPort<S>,
  {
    preview = previewBlockMove(state, selection, port),
    direction,
  }: { preview?: BlockMovePreview; direction: MoveDirection },
): BlockMovePlan<S> {
  if (!["up", "down"].includes(direction))
    throw new ReviewRequired("Choose Move up or Move down");
  const now = previewBlockMove(state, selection, port);
  if (!same(now, preview))
    throw new ReviewRequired("Block order changed; reopen the move controls");
  if (!now[direction]) return { intent: null, state, selection: now.range };
  if (now.kind === "section") {
    const intent = now.moves[direction];
    if (!intent)
      throw new ReviewRequired("Choose an available section movement");
    const next = port.apply(state, intent);
    return {
      intent,
      state: next,
      selection: captureBlockRange(
        next,
        port.view(next),
        now.range.anchor,
        now.range.focus,
      ),
    };
  }
  const first = now.order.indexOf(now.roots[0]),
    last = now.order.indexOf(now.roots.at(-1)!);
  const before =
    direction === "up" ? now.order[first - 1]! : (now.order[last + 2] ?? null);
  const intent: BlockMoveCommand = {
    kind: "batch",
    intents: nonEmpty(
      now.roots.map((node, i) => ({
        kind: "treePlace",
        node,
        from: now.parent,
        parent: now.parent,
        before,
        expected: now.placements[i]!,
      })),
    ),
  };
  const next = port.apply(state, intent);
  return {
    intent,
    state: next,
    selection: captureBlockRange(
      next,
      port.view(next),
      now.range.anchor,
      now.range.focus,
    ),
  };
}
