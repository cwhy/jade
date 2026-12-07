// SPDX-License-Identifier: MPL-2.0
// Legacy state-to-view wiring; algorithms and error translation are checked.
import { selectionStructure } from "./structure.js";
import * as query from "./table-query.js";
export const captureCellRange = query.selectionQuery(
  (state, table, anchor, focus = anchor) =>
    query.captureCellRange(
      state,
      selectionStructure(state),
      table,
      anchor,
      focus,
    ),
);
export const resolveCellRange = query.selectionQuery((state, range) =>
  query.resolveCellRange(state, selectionStructure(state), range),
);
export const captureTableBoundary = query.selectionQuery((state, table) =>
  query.captureTableBoundary(state, selectionStructure(state), table),
);
export const resolveTableBoundary = query.selectionQuery((state, range) =>
  query.resolveTableBoundary(state, selectionStructure(state), range),
);
export const firstCellText = (state, cell) =>
  query.firstCellText(state, () => selectionStructure(state), cell);
export const leaveTableSelection = (state, range) =>
  query.leaveTableSelection(state, () => selectionStructure(state), range);
