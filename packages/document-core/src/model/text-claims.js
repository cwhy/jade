// SPDX-License-Identifier: MPL-2.0
import {locations} from "./locations.js";
import {applyTextClaim} from "./text-claim-effects.js";
import {reviewTextClaimStorage} from "./text-claim-validation.js";
// Cached graph ownership remains a legacy adapter. Mutation and persisted-input
// validation have separate checked contracts; neither certifies the entire state.
export function executeTextClaim(state, intent, action, host) {
  return applyTextClaim(state, intent, action, {...host, locations});
}
export function validateTextClaims(state) {
  reviewTextClaimStorage(state, locations);
}
