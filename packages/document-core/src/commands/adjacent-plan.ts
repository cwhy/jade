// SPDX-License-Identifier: MPL-2.0
import {
  adjacentParagraphTarget,
  adjacentLeafIds,
} from "../model/adjacent-query.js";
import { captureRange, ReviewRequired } from "../selection/text-query.js";
import type { SourceEdge, SourceSide } from "../model/source-edge-query.js";
import type { ContainerEdge } from "../model/container-placement-state.js";
import type { BlockId } from "../types/text.js";
import type {
  DocumentTopology,
  DocumentReadView,
  ContainerNode,
} from "../types/document.js";
import type { StableGap, TextSelection } from "../types/selection.js";
import type { CaretCommandPlan } from "../types/table-commands.js";
export type AdjacentParagraphIntent = {
  readonly kind: "insertAdjacentParagraph";
  readonly block: BlockId;
  readonly side: SourceSide;
} & (
  | { readonly sourceEdge?: never; readonly containerEdge?: never }
  | { readonly sourceEdge: SourceEdge; readonly containerEdge?: ContainerEdge }
);
export interface AdjacentReadView extends DocumentReadView {
  parent(
    id: BlockId,
  ): (ContainerNode & { readonly sourceContainer?: BlockId }) | undefined;
  group(id: BlockId): { readonly blocks: readonly BlockId[] };
}
export type AdjacentState = DocumentTopology & { readonly epoch: number };
export interface AdjacentPlanPort<S extends AdjacentState> {
  readonly action: string;
  view(state: S): AdjacentReadView;
  containerEdge(
    state: S,
    view: AdjacentReadView,
    block: BlockId,
    source: BlockId,
    side: SourceSide,
  ): ContainerEdge;
  sourceEdge(state: S, source: BlockId, side: SourceSide): SourceEdge;
  apply(state: S, intent: AdjacentParagraphIntent): S;
  gapAt(state: S, block: BlockId, offset: number): StableGap;
}
export type AdjacentParagraphPlan<S> =
  | CaretCommandPlan<S, AdjacentParagraphIntent>
  | {
      readonly state: S;
      readonly selection: Pick<TextSelection, "epoch" | "anchor" | "focus">;
      readonly intent?: never;
      readonly after?: never;
    };
export function planAdjacentParagraph<S extends AdjacentState>(
  state: S,
  block: BlockId,
  port: AdjacentPlanPort<S>,
  {
    side = "after",
    reuse = false,
  }: { readonly side?: SourceSide; readonly reuse?: boolean } = {},
): AdjacentParagraphPlan<S> {
  const view = port.view(state),
    node = view.node(block),
    parent = view.parent(block);
  if (!node?.live || !parent || !["before", "after"].includes(side))
    throw new ReviewRequired("Block boundary is unavailable");
  const sources = node.text ? view.group(block).blocks : [block],
    edge = side === "after" ? sources.at(-1) : sources[0];
  if (!edge) throw Error("Block boundary is unavailable");
  const physical = adjacentParagraphTarget(state, edge, side),
    containerEdge =
      physical.parent.id !== (parent.sourceContainer || parent.id)
        ? port.containerEdge(state, view, block, edge, side)
        : null;
  const index = parent.children.indexOf(block),
    nextId = parent.children[index + (side === "after" ? 1 : -1)],
    next = nextId === undefined ? undefined : view.node(nextId);
  if (reuse && next?.live && next.type === "paragraph") {
    const point = { block: next.id, offset: 0 },
      range = captureRange(view, state.epoch, point, point);
    return {
      state,
      selection: {
        epoch: range.epoch,
        anchor: range.anchor,
        focus: range.focus,
      },
    };
  }
  const placement = node.text
    ? {
        ...(containerEdge ? { containerEdge } : {}),
        sourceEdge: port.sourceEdge(state, edge, side),
      }
    : {};
  const intent: AdjacentParagraphIntent = {
      kind: "insertAdjacentParagraph",
      block: edge,
      side,
      ...placement,
    },
    nextState = port.apply(state, intent);
  return {
    intent,
    state: nextState,
    after: port.gapAt(
      nextState,
      adjacentLeafIds(port.action, "paragraph").id,
      0,
    ),
  };
}
