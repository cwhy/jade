// SPDX-License-Identifier: MPL-2.0
import { documentView } from "../document/read.js";
import { apply } from "../model/engine.js";
import { planReplace } from "./replace.js";
import { planCodePaste as plan } from "./code-paste-plan.js";
// Envelope/replacement wiring remains here until the full command layer migrates.
export function planCodePaste(state, range, value, op, options) {
  return plan(state, range, value, {
    action: op.id,
    view: documentView,
    replace: (current, selection, fragment, action, settings) =>
      planReplace(current, selection, fragment, { ...op, id: action }, settings),
    apply: (current, intent) => apply(current, { ...op, intent }),
  }, options);
}
