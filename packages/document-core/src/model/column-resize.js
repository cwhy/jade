// SPDX-License-Identifier: MPL-2.0
// Grid reachability uses the existing state-to-view adapter. Algorithms are checked.
import { tableGrid } from "../selection/grid.js";
import * as model from "./table-size-model.js";
export {
  MIN_COLUMN_WIDTH,
  MAX_COLUMN_WIDTH,
  validateColumnWidthOwners,
} from "./table-size-model.js";
export const columnResizeWitness = (state, table, column) =>
  model.columnResizeWitness(state, table, column, tableGrid);
export const validateColumnResize = (state, intent) =>
  model.validateColumnResize(state, intent, tableGrid);
export const executeColumnResize = (state, intent, action, host) =>
  model.executeColumnResize(state, intent, action, host, tableGrid);
