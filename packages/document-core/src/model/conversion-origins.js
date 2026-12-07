// SPDX-License-Identifier: MPL-2.0
// Graph reads stay in the adapter; source membership is checked independently
// of presentation and each origin's Undo owner.
import { scopeProjection } from "./conversion-scope.js";
import { proseProjectionSources } from "./join-ledger.js";
import {
  projectConversionOrigins,
  assertConversionOrigins,
} from "./conversion-origin-plan.js";
export { originScopes, subsetOrigins } from "./conversion-origin-plan.js";
const project = (state, parent, scope) =>
  scope
    ? scopeProjection(state, parent, scope)
    : proseProjectionSources(state, parent);
export const conversionProjection = (state, entry) =>
  projectConversionOrigins(state, entry, project);
export function validateOrigins(state, entry) {
  if (!entry.origins) return;
  assertConversionOrigins(
    state,
    entry.parent,
    entry.scope,
    entry.origins,
    entry.windows,
    project,
  );
}
