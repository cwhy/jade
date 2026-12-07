// SPDX-License-Identifier: MPL-2.0
import {
  beginCreationPlacement as begin,
  executeCreationPlacementActive as activate,
} from "./creation-placement-lifecycle.js";
import { reconcileCreationContent } from "./creation-lifecycle.js";
export { finishCreationPlacement } from "./creation-placement-lifecycle.js";
export { validateCreationPlacements } from "./creation-placement-validation.js";
// The engine dispatches commands and content reconciliation through this adapter.
const placementHost = (state, host) => ({
  fail: host.fail,
  execute: (intent, action) => host.execute(intent, action),
  write: (key) => host.write(key),
  reconcileCreation: (id, action) =>
    reconcileCreationContent(state, id, { ...host, action }),
});
export function beginCreationPlacement(state, intent, action, host) {
  return intent.kind === "creationItemMove" ||
    intent.kind === "creationParagraphExit"
    ? begin(state, intent, action, placementHost(state, host))
    : null;
}
export function executeCreationPlacementActive(state, intent, action, host) {
  return activate(state, intent, action, placementHost(state, host));
}
