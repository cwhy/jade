import {
  creationRecords,
  reviewCreationOwnership,
} from "./creation-validation.js";
import { executeCreationActivity } from "./creation-activity.js";
import { boundaryHoldHost } from "./boundary-hold-host.js";
import { reconcileCreationContent as reconcileContent } from "./creation-content.js";
import { reconcileCreationSource } from "./creation-source.js";
import { projectCreations as project } from "./creation-projector.js";
import { prepareCreationTarget as prepareTarget } from "./creation-target.js";
import {
  reviewCreationScope as requireScope, reviewRetainedCreationPlacement,
} from "./creation-queries.js";
import { validateDisplayHolds } from "./display-slot.js";
// SPDX-License-Identifier: MPL-2.0
import {validateContainerRecord} from "./container-edge.js";
import { validateSourceEdgeHold } from "./source-edge.js";
// Isolated creation-ownership experiment. A birth can be inactive while text
// from an independent operation still needs a minimal grammatical container.
import { predecessor } from "./draft.js";
import { isImmutable } from "./immutable.js";
const checkedCreations = new WeakMap();
export { attachCreation, reviveCreationBoundary } from "./creation-geometry.js";
// Canonical activation is distinct from materialized source and content state.
export { heldCreation } from "./creation-queries.js";
function contentHost(state, host) {
  return {
    get action() {
      return host.action;
    },
    fail: host.fail,
    write: (field) => host.write(field),
    holdHost: () => boundaryHoldHost(state, host),
    replayContent: (inverse, action) => host.execute(inverse, action),
  };
}
export function reconcileCreationContent(state, id, host) {
  reconcileContent(state, id, contentHost(state, host));
}
export function executeCreationActive(state, intent, action, host) {
  return executeCreationActivity(state, intent, action, {
    fail: message => host.fail(message),
    reviewPlacement: record => reviewRetainedCreationPlacement(state, record, host.fail),
    reviewScope: record => requireScope(state, record, host.fail),
    setActive: (record, active) => {
      host.write("creations")[record.id] = { ...record, active };
    },
    reconcileContent: (id, action) => reconcileCreationContent(state, id, { ...host, action }),
    reconcileSource: (id, action) =>
      reconcileCreationSource(state, id, {
        ...host,
        action,
        hasSourceSteps: (inverse) => Boolean(inverse.intents.length),
        replaySource(inverse, inverseAction) {
          return this.execute(inverse, inverseAction);
        },
      }),
  });
}
export function prepareCreationTarget(state, intent, host) {
  switch (intent.kind) {
    case "insert":
    case "listEnter":
    case "proseEnter":
      prepareTarget(state, intent, host);
  }
}
export function projectCreations(state, host) {
  project(state, predecessor(state), host, contentHost);
}
const creationOwnershipReview = {
  sourceEdge: validateSourceEdgeHold,
  display: (state, record) =>
    validateDisplayHolds(state, record, validateSourceEdgeHold),
  container: validateContainerRecord,
};
export function validateCreations(state) {
  const records = creationRecords(state.creations);
  const { nodes, listFamilies, root } = state;
  // Boundary reviews follow retained family holds and root-selected ledgers.
  const stable =
    typeof root === "string" &&
    isImmutable(records) &&
    isImmutable(nodes) &&
    isImmutable(listFamilies);
  const cached = stable ? checkedCreations.get(records) : undefined;
  if (
    cached &&
    cached.nodes === nodes &&
    cached.listFamilies === listFamilies &&
    cached.root === root
  )
    return;
  reviewCreationOwnership(state, records, creationOwnershipReview);
  if (stable) checkedCreations.set(records, { nodes, listFamilies, root });
}

export {
  creationGapAfterStart,
  creationRequiresJoinExpansion,
} from "./creation-queries.js";
