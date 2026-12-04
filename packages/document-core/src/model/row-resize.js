// SPDX-License-Identifier: MPL-2.0
// Grid reachability uses the existing state-to-view adapter. Algorithms are checked.
import { tableGrid } from "../selection/grid.js";
import * as model from "./table-size-model.js";
export {
  MIN_ROW_HEIGHT,
  MAX_ROW_HEIGHT,
  validateRowHeightOwners,
} from "./table-size-model.js";
export const rowResizeWitness = (state, table, row) =>
  model.rowResizeWitness(state, table, row, tableGrid);
export const validateRowResize = (state, intent) =>
  model.validateRowResize(state, intent, tableGrid);
export const executeRowResize = (state, intent, action, host) =>
  model.executeRowResize(state, intent, action, host, tableGrid);
