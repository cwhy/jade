// SPDX-License-Identifier: MPL-2.0
import { apply } from "../model/engine.js";
import { prepareInlineFormat } from "./inline-format-plan.js";
export { inlineProperties, summarizeFormat } from "./inline-format-plan.js";
// Legacy operation/state adapter; text and cell formatting share one checked planner.
export function planInlineFormat(state, selection, op, atoms, options) {
  const intent = prepareInlineFormat(atoms, options);
  return {
    intent,
    state: intent ? apply(state, { ...op, intent }) : state,
    selection,
  };
}
