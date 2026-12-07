// SPDX-License-Identifier: MPL-2.0
import { selectionStructure } from "../selection/structure.js";
import { textReplacementMatches as matches, prepareTextReplacement as prepare } from "./text-replacement-plan.js";
export { validateTextReplacement, replacementMarks } from "./text-replacement-plan.js";
const order = state => selectionStructure(state).order;
export function textReplacementMatches(state, query, matchCase, read) {
  return matches(state, query, matchCase, { read, order });
}
export function prepareTextReplacement(state, intent, host) {
  return prepare(state, intent, { ...host, order });
}
