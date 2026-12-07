// SPDX-License-Identifier: MPL-2.0
// Legacy grid/presentation bindings; the review and retained lifecycle are checked.
import {
  tableGrid,
  resolveCellRange,
  captureCellRange,
} from "../selection/grid.js";
import { cellWitness, cellsAlreadyEmpty } from "./cell-clear.js";
import * as query from "./table-deletion-query.js";
import * as model from "./table-deletion-model.js";
export { validateDeletedStructures } from "./table-deletion-query.js";
const readPort = {
  grid: (...args) => tableGrid(...args),
  resolveRange: (...args) => resolveCellRange(...args),
  captureRange: (...args) => captureCellRange(...args),
  witness: (...args) => cellWitness(...args),
  empty: (...args) => cellsAlreadyEmpty(...args),
};
export const deletionPlan = (state, selection, axis) =>
  query.deletionPlan(state, selection, axis, readPort);
export const validateTableDelete = (state, intent) =>
  query.validateTableDelete(state, intent, readPort);
export const executeTableDelete = (state, intent, action, host) =>
  model.executeTableDelete(state, intent, action, host, readPort);
