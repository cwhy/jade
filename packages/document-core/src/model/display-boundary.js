// SPDX-License-Identifier: MPL-2.0
import { readDisplayEndpoints, validateDisplayBoundary } from "./display-boundary-admission.js";
import { captureDisplayBoundary, displayOriginsDiffer } from "./conversion-capture-plan.js";
import { executeDisplayJoinEffect } from "./conversion-effects.js";
import { reviewDisplayLedger } from "./conversion-ledger-review.js";
import { joinedConversionDisplay } from "./conversion-display-plan.js";
import { sourceRecordRetired } from "./source-lifecycle.js";
// A visible cut can connect retained sources without reparenting either source.
import { conversionLayout, windowFor, members } from "./text-conversion.js";
import { conversionProjection } from "./conversion-origins.js";
import { treeParent } from "./tree.js";
const entries = (s) => s.nodes[s.root].displayJoins || [];

const capturePort = {
  parent: (state, block) => treeParent(state, block),
  projection: (state, parent, scope) => conversionProjection(state, {parent,scope}),
  extent: (state, block) => windowFor(state, block),
  review: (state, intent) => validateDisplayJoin(state, intent),
};
export function needsDisplayBoundary(state, left, right) {
  return displayOriginsDiffer(state,left,right,capturePort.parent);
}
export function captureDisplayJoin(state, parent, left, right) {
  return captureDisplayBoundary(state,parent,left,right,capturePort);
}
const admissionPort = {
  projection: (state, parent, scope) => conversionProjection(state, {parent,scope}),
  members: (state, extent) => members(state, extent),
  layout: (state, parent) => conversionLayout(state, parent),
  differentOrigins: (state, left, right) => needsDisplayBoundary(state, left, right),
};
function endpoints(state, intent) {
  return readDisplayEndpoints(state, intent, admissionPort);
}
export function displayJoinBlocks(state, intent) {
  const pair=endpoints(state,intent);
  return [pair.left.block,pair.right.block];
}
export function validateDisplayJoin(state, intent) {
  validateDisplayBoundary(state,intent,admissionPort);
}
export function executeDisplayJoin(state, intent, action, {write, execute, fail}) {
  return executeDisplayJoinEffect(state, intent, action, {
    entries,
    review(state, input) { validateDisplayJoin(state, input); return input; },
    retired: sourceRecordRetired,
    family: (state, source) => Object.values(state.listFamilies).find(family => family.source === source),
    execute,
    store(displayJoins) {
      write("nodes")[state.root] = {...state.nodes[state.root], displayJoins};
    },
    retiredConflict: fail,
  });
}
export function projectDisplayJoins(state, parent, input) {
  return joinedConversionDisplay(parent, input, {
    entries: () => entries(state),
    retired: entry => sourceRecordRetired(state, entry),
    endpoints(entry) {
      const pair=endpoints(state,entry);
      return [pair.left.block,pair.right.block];
    },
  });
}
export function validateDisplayLedger(state) {
  reviewDisplayLedger(state, {
    entries,
    parentKind: (state, parent) => state.nodes[parent]?.type,
    retired: sourceRecordRetired,
    endpoints,
  });
}
