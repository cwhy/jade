// SPDX-License-Identifier: MPL-2.0
import { apply, gapAt } from "../model/engine.js";
import { rowIds } from "../model/table-rows.js";
import { selectionStructure } from "../selection/structure.js";
import * as query from "./table-plan.js";
// Shared legacy binding for explicit insertion and Tab at the last cell.
export const rowPlanPort = (op) => ({
  view: selectionStructure,
  gapAt,
  rowParagraphs: (count) => rowIds(op.id, count).paragraphs,
  apply: (state, intent) => apply(state, { ...op, intent }),
});
export const planInsertRow = (state, range, op, options) =>
  query.planInsertRow(state, range, rowPlanPort(op), options);
