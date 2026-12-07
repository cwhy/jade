// SPDX-License-Identifier: MPL-2.0
import { conversionEffectBatch } from "./conversion-effects.js";
import { validateSectionInput, reviewSectionInput } from "./section-admission.js";
import {
  captureCodeSections,
  hasPreservedBlocks,
} from "./section-capture-plan.js";
import { conversionProjection } from "./conversion-origins.js";
// Convert prose sections using the existing reducers; preserve code/media identities.
import {
  captureConversion,
  captureScopedStyle,
  contributionMembers,
  conversionLoss,
  validateConversionReview,
  executeConversion,
  conversionLayout,
} from "./text-conversion.js";
export const hasPreservedSections = (state, parent, blocks) =>
  hasPreservedBlocks(conversionLayout(state, parent), blocks);
const capturePort = {
  layout: conversionLayout,
  parentKind: (state, parent) => state.nodes[parent]?.type,
  capture(state, parent, blocks) {
    const part =
      captureScopedStyle(state, parent, blocks, "code") ||
      captureConversion(state, parent, blocks, "code");
    const loss = conversionLoss(state, part);
    return { ...part, ...(loss.length ? { loss } : {}) };
  },
  validate: validateTextSections,
};
export const captureTextSections = (state, parent, blocks) =>
  captureCodeSections(state, parent, blocks, capturePort);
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
export function validateTextSections(state, intent) {
  validateSectionInput(state, intent, admissionPort);
}
export function executeTextSections(state, intent, action, host) {
  const parts = reviewSectionInput(state, intent, admissionPort);
  return conversionEffectBatch(parts, action,
    (part, id) => executeConversion(state, part, id, host));
}
