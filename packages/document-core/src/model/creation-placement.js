// SPDX-License-Identifier: MPL-2.0
import {
  beginCreationPlacement as begin,
  finishCreationPlacement as finish,
  executeCreationPlacementActive as activate,
} from "./creation-placement-lifecycle.js";
import { reconcileCreationContent } from "./creation-lifecycle.js";
export { validateCreationPlacements } from "./creation-placement-validation.js";
// Full creation records and command admission remain legacy. The checked lifecycle
// can only patch a dependency hold and request content reconciliation.
const placementHost = (state, host) => ({
  fail: host.fail,
  execute: (intent, action) => host.execute(intent, action),
  write: (key) => host.write(key),
  setCreationHold: (id, placement, active) => {
    const record = state.creations[id];
    host.write("creations")[id] = {
      ...record,
      holds: { ...record.holds, [placement]: active },
    };
  },
  reconcileCreation: (id, action) =>
    reconcileCreationContent(state, id, { ...host, action }),
});
export function beginCreationPlacement(state, intent, action, host) {
  return ["creationItemMove", "creationParagraphExit"].includes(intent.kind)
    ? begin(state, intent, action, placementHost(state, host))
    : null;
}
export function finishCreationPlacement(
  state,
  id,
  held,
  intent,
  inverse,
  host,
) {
  return finish(state, id, held, intent, inverse, placementHost(state, host));
}
export function executeCreationPlacementActive(state, intent, action, host) {
  return activate(state, intent, action, placementHost(state, host));
}
