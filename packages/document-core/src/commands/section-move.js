// SPDX-License-Identifier: MPL-2.0
import {
  captureSectionMove,
  validateSectionMove,
} from "../model/section-placement.js";
import { apply } from "../model/engine.js";
export const previewSectionMove = (state, parent, block, direction) => ({
  epoch: state.epoch,
  intent: captureSectionMove(state, parent, block, direction),
});
export function planSectionMove(state, preview, op) {
  if (preview?.epoch !== state.epoch)
    throw Error("Review movement in the current document");
  validateSectionMove(state, preview.intent);
  return {
    intent: preview.intent,
    state: apply(state, { ...op, intent: preview.intent }),
  };
}
