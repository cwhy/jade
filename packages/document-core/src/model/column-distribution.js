// SPDX-License-Identifier: MPL-2.0
// The legacy grid adapter owns reachability; checked sizing owns distribution.
import { tableGrid } from "../selection/grid.js";
import * as model from "./table-distribution.js";
export { distributionWidth } from "./table-distribution.js";
export const distributionWitness = (state, table) =>
  model.distributionWitness(state, table, tableGrid);
export const validateDistribution = (state, intent) =>
  model.validateDistribution(state, intent, tableGrid);
export const executeDistribution = (state, intent, action, host) =>
  model.executeDistribution(state, intent, action, host, tableGrid);
