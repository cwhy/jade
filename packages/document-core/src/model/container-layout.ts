// SPDX-License-Identifier: MPL-2.0
// Baseline placements are document structure rather than historical operations.
import type { BlockId } from "../types/text.js";
import type {
  ListInterruption,
  ValidatedLayoutState,
} from "./container-placement-state.js";
export { validateContainerLayouts } from "./container-placement-admission.js";
import { resolveSourceEdge } from "./source-edge-query.js";
import type { SourceBoundaryState } from "./source-edge-query.js";
export interface ListLayoutReadState
  extends SourceBoundaryState,
    ValidatedLayoutState {
  readonly nodes: ValidatedLayoutState["nodes"];
}
export type BaselinePlacement = ListInterruption & {
  readonly target: BlockId;
  readonly rank: 0;
};
export function baselinePlacements(
  state: ListLayoutReadState,
  parent: BlockId,
): readonly BaselinePlacement[] {
  const node = state.nodes[parent];
  if (!node?.listInterruptions?.length) return [];
  if (!node.children) throw Error("Invalid logical list layout");
  return node.listInterruptions.flatMap((entry) => {
    if (
      (!node.children.includes(entry.scope) && !entry.slot?.home) ||
      !state.nodes[entry.scope]?.live
    )
      return [];
    const anchor = state.nodes[entry.anchor];
    if (!anchor) throw Error("Invalid list interruption");
    const target = anchor.text
      ? resolveSourceEdge(
          state,
          { source: entry.anchor, cut: null },
          entry.side,
        )
      : entry.anchor;
    return [{ ...entry, target, rank: 0 as const }];
  });
}
