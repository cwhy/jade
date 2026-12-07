// SPDX-License-Identifier: MPL-2.0
import { documentView } from "../document/read.js";
import { resolveRange } from "../selection/range.js";
import { findCharacter, text } from "../model/engine.js";
import { summarizeFormat, planInlineFormat } from "./inline-format.js";
import { textFormatTargets } from "./text-format-targets.js";
const host = {
  resolve: resolveRange,
  locate: findCharacter,
  view: documentView,
  text,
};
const selected = (state, range) => textFormatTargets(state, range, host);
export function textFormatState(state, range, property) {
  const { atoms, skippedCode } = selected(state, range);
  return { ...summarizeFormat(atoms, property), skippedCode };
}
export function planTextFormat(state, range, op, options) {
  const { atoms, skippedCode } = selected(state, range);
  return {
    ...planInlineFormat(state, range, op, atoms, options),
    notice: skippedCode
      ? "Code text skipped; use whole-cell formatting for code styles"
      : "",
  };
}
