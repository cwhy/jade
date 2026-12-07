// SPDX-License-Identifier: MPL-2.0
import { validateBodySectionInput } from "./section-admission.js";
import { captureBodySectionPlan } from "./section-capture-plan.js";
import { conversionProjection } from "./conversion-origins.js";
// A multi-block Body conversion preserves each effective code boundary. The
// existing section reducer makes the whole action atomic and owns its Undo.
import {
  captureConversion,
  captureScopedStyle,
  conversionLayout,
  contributionMembers,
  validateConversionReview,
} from "./text-conversion.js";
const fail = (message) => {
  throw Error("Body sections: " + message);
};
const capturePort = {
  layout: conversionLayout,
  capture: (state, parent, blocks) =>
    captureScopedStyle(state, parent, blocks, "paragraph") ||
    captureConversion(state, parent, blocks, "paragraph"),
  validate: validateBodySections,
  fail,
};
export const captureBodySections = (state, parent, blocks) =>
  captureBodySectionPlan(state, parent, blocks, capturePort);
const admissionPort = {
  layout: conversionLayout,
  review(state, input) {
    validateConversionReview(state, input);
    return input;
  },
  owners(state, part) {
    const projection = conversionProjection(state, part);
    return contributionMembers(state, part).map((id) =>
      projection.owner.get(id),
    );
  },
};
export function validateBodySections(state, intent) {
  validateBodySectionInput(state, intent, admissionPort);
}
