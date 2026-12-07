// SPDX-License-Identifier: MPL-2.0
import * as plans from "./list-command-plan.js";
import { isRetainedListSuffix } from "./list-suffix.js";
import { orderedCreationPlacements } from "./creation-placement-projection.js";
import { enterMarker } from "./list-marker.js";
import { apply, gapAt, resolveGap } from "./engine.js";
import { ReviewRequired, validateDestination } from "../selection/range.js";
const host = {
  apply: (...args) => apply(...args),
  gap: (...args) => gapAt(...args),
  resolve: (...args) => resolveGap(...args),
  validate: (...args) => validateDestination(...args),
  length: (state, block) => state.replicas[state.nodes[block].text].length,
  placements: (...args) => orderedCreationPlacements(...args),
  suffix: (...args) => isRetainedListSuffix(...args),
  marker: (...args) => enterMarker(...args),
  fail: (message) => new ReviewRequired(message),
};
export const planListIndent = (state, range, op, options) =>
  plans.planListIndent(state, range, op, host, options);
export const planListEnter = (state, range, op) =>
  plans.planListEnter(state, range, op, host);
export const planListBackspace = (state, range, op) =>
  plans.planListBackspace(state, range, op, host);
