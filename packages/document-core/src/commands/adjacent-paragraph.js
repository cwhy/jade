// SPDX-License-Identifier: MPL-2.0
import {logicalContainerId} from "../model/list-continuation.js";
import {captureContainerEdge} from "../model/container-edge.js";
import { captureSourceEdge } from "../model/source-edge.js";
import { apply, gapAt } from "../model/engine.js";
import { captureRange, ReviewRequired } from "../selection/range.js";
import { adjacentParagraphTarget } from "../model/adjacent-paragraph.js";
import { documentView } from "../document/read.js";
export function planAdjacentParagraph(
  state,
  block,
  op,
  { side = "after", reuse = false } = {},
) {
  const view = documentView(state), node = view.node(block),
    parent = view.parent(block);
  if (!node?.live || !parent || !["before", "after"].includes(side))
    throw new ReviewRequired("Block boundary is unavailable");
  const sources = node.text ? view.group(block).blocks : [block],
    edge = side === "after" ? sources.at(-1) : sources[0],
    physical = adjacentParagraphTarget(state, edge, side);
  // A projected source needs an independently owned outer-container fence.
  // Virtual fragments retain the same owning list item.
  const containerEdge = physical.parent.id !== logicalContainerId(parent)
    ? captureContainerEdge(state,view,block,edge,side) : null;
  const index = parent.children.indexOf(block),
    next = view.node(parent.children[index + (side === "after" ? 1 : -1)]);
  if (reuse && next?.live && next.type === "paragraph") {
    const range = captureRange(
      state,
      { block: next.id, offset: 0 },
      { block: next.id, offset: 0 },
    );
    return {
      state,
      selection: { epoch: range.epoch, anchor: range.anchor, focus: range.focus },
    };
  }
  const intent = { kind: "insertAdjacentParagraph", block: edge, side, ...(containerEdge?{containerEdge}:{}), ...(node.text ? {sourceEdge:captureSourceEdge(state,edge,side)} : {}) },
    nextState = apply(state, { ...op, intent });
  return { intent, state: nextState, after: gapAt(nextState, op.id + ":paragraph", 0) };
}
