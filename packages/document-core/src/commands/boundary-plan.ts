// SPDX-License-Identifier: MPL-2.0
import {
  resolveTableBoundary,
  selectionQuery,
} from "../selection/table-query.js";
import { ReviewRequired } from "../selection/text-query.js";
import { boundaryParagraphIds } from "../model/boundary-paragraph.js";
import type { TableSelectionState } from "../selection/table-query.js";
import type { DocumentReadView } from "../types/document.js";
import type { BlockId } from "../types/text.js";
import type { StableGap, BoundarySelection } from "../types/selection.js";
import type { CaretCommandPlan } from "../types/table-commands.js";
import type { InsertBoundaryParagraph } from "../model/boundary-paragraph-state.js";
export interface BoundaryParagraphPlanPort<S extends TableSelectionState> {
  readonly action: string;
  view(state: S): DocumentReadView;
  apply(state: S, intent: InsertBoundaryParagraph): S;
  gapAt(state: S, block: BlockId, offset: number): StableGap;
}
export function planBoundaryParagraph<S extends TableSelectionState>(
  state: S,
  range: BoundarySelection,
  port: BoundaryParagraphPlanPort<S>,
  { text = "" }: { readonly text?: string } = {},
): CaretCommandPlan<S, InsertBoundaryParagraph> {
  const at = selectionQuery(() =>
    resolveTableBoundary(state, port.view(state), range),
  )();
  if (typeof text !== "string")
    throw new ReviewRequired("Boundary text must be a string");
  if (state.nodes[at.parent]?.type !== "doc")
    throw new ReviewRequired(
      "Typing at a nested table boundary is not qualified yet",
    );
  const intent: InsertBoundaryParagraph = {
      kind: "insertBoundaryParagraph",
      parent: at.parent,
      table: at.before,
      text,
    },
    next = port.apply(state, intent);
  return {
    intent,
    state: next,
    after: port.gapAt(
      next,
      boundaryParagraphIds(port.action).block,
      [...text].length,
    ),
  };
}
