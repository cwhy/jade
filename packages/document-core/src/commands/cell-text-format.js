// SPDX-License-Identifier: MPL-2.0
import { text, apply } from "../model/engine.js";
import { resolveCellRange } from "../selection/grid.js";
import { summarizeFormat } from "./inline-format.js";
import { cellFormatTargets, prepareCellFormat } from "./cell-format-plan.js";
const host = { resolve: resolveCellRange, text };
export function cellTextFormatState(state, selection, property) {
  const { atoms, cells } = cellFormatTargets(state, selection, host);
  return { ...summarizeFormat(atoms, property), cells };
}
export function planCellTextFormat(state, selection, op, options) {
  const intent = prepareCellFormat(state, selection, options, host);
  return {
    intent,
    state: intent ? apply(state, { ...op, intent }) : state,
    selection,
  };
}
