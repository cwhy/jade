// SPDX-License-Identifier: MPL-2.0
import {
  validateDestination,
  ReviewRequired,
} from "../selection/text-query.js";
import type { BlockId } from "../types/text.js";
import type { TextSelection } from "../types/selection.js";
import type { DocumentReadView } from "../types/document.js";
import type { LogicalDocumentView } from "../types/read-view.js";
import type { TextDeleteDirection } from "../types/text-commands.js";
import type { DisplayJoin } from "../types/display-join.js";
import type { JoinCommand } from "../model/join-contribution-state.js";
import type { CaretCommandPlan } from "../types/table-commands.js";

export type ProseBoundaryJoin = JoinCommand | DisplayJoin;
export interface ProseJoinPort<S> {
  view(state: S): DocumentReadView & Pick<LogicalDocumentView, "group">;
  join(
    state: S,
    parent: BlockId,
    left: BlockId,
    right: BlockId,
  ): ProseBoundaryJoin;
  apply(state: S, intent: ProseBoundaryJoin): S;
}

export function planProseJoin<S extends { readonly epoch: number }>(
  state: S,
  range: TextSelection,
  direction: TextDeleteDirection,
  port: ProseJoinPort<S>,
): CaretCommandPlan<S, ProseBoundaryJoin | null> {
  if (direction !== "backward" && direction !== "forward")
    throw new ReviewRequired("Unknown deletion direction");
  const view = port.view(state);
  validateDestination(view, state.epoch, range);
  const at = view.resolveGap(range.start),
    node = view.node(at.block),
    owner = node && view.parent(node.id);
  if (
    !range.collapsed ||
    node?.type !== "paragraph" ||
    !owner ||
    (owner.type !== "doc" && owner.type !== "cell")
  )
    throw new ReviewRequired("Choose a prose paragraph boundary");
  const index = owner.children.indexOf(node.id),
    adjacentId = owner.children[index + (direction === "backward" ? -1 : 1)],
    adjacent = adjacentId === undefined ? undefined : view.node(adjacentId),
    left = direction === "backward" ? adjacent : node,
    right = direction === "backward" ? node : adjacent;
  if (left?.type !== "paragraph" || right?.type !== "paragraph")
    return { intent: null, state, after: range.start };
  const after = view.gapAt(left.id, view.length(left.id)),
    rightSource = view.group(right.id).blocks[0],
    rightStart = view.gapAt(right.id, 0),
    leftSource = view.group(left.id).blocks.at(-1);
  if (leftSource === undefined || rightSource === undefined)
    throw new ReviewRequired("Selected Body boundary has no retained source");
  const intent = port.join(state, owner.id, leftSource, rightSource),
    next = port.apply(state, intent),
    result = port.view(next);
  if (result.resolveGap(rightStart).block !== result.resolveGap(after).block)
    throw new ReviewRequired("Selected Body boundary did not join");
  return { intent, state: next, after };
}
