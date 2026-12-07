// SPDX-License-Identifier: MPL-2.0
// Transitional state-to-view adapter; all grid query algorithms are checked.
import { selectionStructure } from "./structure.js";
import * as query from "./grid-query.js";
export const tableGrid = (state, table) => query.tableGrid(state, selectionStructure(state), table);
export const captureCellRange = (state, table, anchor, focus = anchor) => query.captureCellRange(state, selectionStructure(state), table, anchor, focus);
export const resolveCellRange = (state, range) => query.resolveCellRange(state, selectionStructure(state), range);
export const captureTableBoundary = (state, table) => query.captureTableBoundary(state, selectionStructure(state), table);
export const resolveTableBoundary = (state, range) => query.resolveTableBoundary(state, selectionStructure(state), range);
