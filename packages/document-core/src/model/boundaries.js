// SPDX-License-Identifier: MPL-2.0
import { members } from "./boundary-order-query.js";
export { members, compareErasedBoundaries } from "./boundary-order-query.js";
import { recordBoundary, recordErasureBoundary } from "./boundary-recording.js";
import { deleteRecordedBoundaries } from "./boundary-deletion.js";
export { deletionBoundaryContext } from "./boundary-deletion.js";
import { insertRecordedBoundaries } from "./boundary-insertion.js";
import { repartitionRecordedBoundaries } from "./boundary-repartition.js";
import { writable, erase } from "./draft.js";
// Exact erasure membership as immutable, interned prefix chains. Each erasure
// has one head; a link records a cut ordinal, its erased offset and its prefix.
export function rememberBoundary(state, id, block, offset) {
  return recordBoundary(state, id, block, offset, field => writable(state, field));
}

export function repartitionBoundaries(
  state,
  sources,
  destinations,
  splitCut = null,
  listCuts = [],
) {
  return repartitionRecordedBoundaries(state, sources, destinations, splitCut, listCuts, field => writable(state, field));
}
export function insertAtBoundaries(
  state,
  block,
  at,
  length,
  gap,
  restoration = false,
  context = null,
) {
  return insertRecordedBoundaries(state, block, at, length, gap, restoration, context, field => writable(state, field));
}
export function deleteAtBoundaries(state, block, from, length, erasure, batch) {
  return deleteRecordedBoundaries(state, block, from, length, erasure, batch, field => writable(state, field));
}
export function erasureCuts(state, key) {
  return state.erasures[key]
    ? members(state, state.erasures[key]).map(([n, at]) => [
        state.boundaryOrder[n],
        at,
      ])
    : [];
}
export function clearErasure(state, key) {
  erase(state, "erasures", key);
}
export { validateBoundaryLedger as validateBoundaries } from "./boundary-review.js";

// A new boundary authored offline inside erased text still has an exact place
// in that erased run. Retain its membership so restoration can repartition it.
export function addErasureBoundary(state, key, id, at) {
  return recordErasureBoundary(state, key, id, at, field => writable(state, field));
}
