// SPDX-License-Identifier: MPL-2.0
import { text } from "../model/engine.js";
import { selectionStructure } from "../selection/structure.js";
import { reviewTextReplacement as review } from "./text-replacement-review.js";
export function reviewTextReplacement(state, options = {}) {
  return review(state, options, { read: text, order: current => selectionStructure(current).order });
}
