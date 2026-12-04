// SPDX-License-Identifier: MPL-2.0
// Legacy model/operation wiring; planning and preview comparison are checked.
import { documentView } from "../document/read.js";
import { apply } from "../model/engine.js";
import { captureSectionMove } from "../model/section-placement.js";
import * as planner from "./block-move-plan.js";
const read = { view: documentView, captureSectionMove };
export const previewBlockMove = (state, selection) =>
  planner.previewBlockMove(state, selection, read);
export function planBlockMove(state, selection, op, options = {}) {
  return planner.planBlockMove(
    state,
    selection,
    {
      ...read,
      apply: (current, intent) => apply(current, { ...op, intent }),
    },
    options,
  );
}
