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
export function validateBoundaries(
  state,
  emptyCandidates = Object.values(state.nodes),
) {
  if (
    !Array.isArray(state.boundaryOrder) ||
    !Array.isArray(state.cutLinks) ||
    !state.erasures ||
    typeof state.erasures !== "object"
  )
    throw Error("Invalid shared cut index");
  for (const node of emptyCandidates) {
    const replica = state.replicas[node.text];
    if (
      node.live &&
      replica?.length === 0 &&
      !state.boundaries?.[`${node.text}:empty`]
    )
      throw Error("Empty text has no structural boundary");
  }
  if (Object.keys(state.boundaries).length !== state.boundaryOrder.length)
    throw Error("Invalid structural boundary ordinal count");
  for (const [id, cut] of Object.entries(state.boundaries)) {
    const node = state.nodes[cut.block],
      replica = state.replicas[node?.text];
    const retired =
      !!cut.retiredBy &&
      node?.live === false &&
      node.retiredBy === cut.retiredBy &&
      replica?.retired === true;
    if (
      (!node?.live && !retired) ||
      (node?.live && cut.retiredBy) ||
      !replica ||
      !Number.isSafeInteger(cut.offset) ||
      cut.offset < 0 ||
      cut.offset > replica.length ||
      !Number.isSafeInteger(cut.ordinal) ||
      state.boundaryOrder[cut.ordinal] !== id ||
      "erased" in cut
    )
      throw Error("Invalid structural boundary");
  }
  // Earlier link references form an acyclic graph. Strictly increasing ordinals
  // prevent duplicate membership. Prefix maxima validate each erasure in O(1).
  const maxima = [];
  for (const [id, link] of state.cutLinks.entries()) {
    const prev = link.previous;
    if (
      (prev !== null &&
        (!Number.isSafeInteger(prev) || prev < 0 || prev >= id)) ||
      !Number.isSafeInteger(link.ordinal) ||
      link.ordinal < 0 ||
      link.ordinal >= state.boundaryOrder.length ||
      !Number.isSafeInteger(link.at) ||
      link.at < 0
    )
      throw Error("Invalid cut membership link");
    if (prev !== null && state.cutLinks[prev].ordinal >= link.ordinal)
      throw Error("Cut membership order must increase");
    maxima.push(Math.max(link.at, prev === null ? 0 : maxima[prev]));
  }
  for (const [key, entry] of Object.entries(state.erasures)) {
    if (!state.boundaries[key]) throw Error("Missing erasure start");
    if (
      !Number.isSafeInteger(entry.length) ||
      entry.length < 1 ||
      !Number.isSafeInteger(entry.head) ||
      entry.head < 0 ||
      entry.head >= state.cutLinks.length ||
      maxima[entry.head] > entry.length
    )
      throw Error("Invalid erasure head/offset");
  }
}

// A new boundary authored offline inside erased text still has an exact place
// in that erased run. Retain its membership so restoration can repartition it.
export function addErasureBoundary(state, key, id, at) {
  return recordErasureBoundary(state, key, id, at, field => writable(state, field));
}
