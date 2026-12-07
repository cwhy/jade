// SPDX-License-Identifier: MPL-2.0
import { tableGrid } from "../selection/grid.js";
import * as model from "./table-order.js";
export { reordered, validateTableOrderOwners } from "./table-order.js";
export const tableOrderWitness = (state, table, axis) =>
  model.tableOrderWitness(state, table, axis, tableGrid);
export const validateTableMove = (state, intent) =>
  model.validateTableMove(state, intent, tableGrid);
export const executeTableMove = (state, intent, action, host) =>
  model.executeTableMove(state, intent, action, host, tableGrid);
