import {
  creationRecords,
  reviewCreationOwnership,
} from "./creation-validation.js";
import { executeCreationActivity } from "./creation-activity.js";
import { boundaryHoldHost } from "./boundary-hold-host.js";
import { reconcileCreationContent as reconcileContent } from "./creation-content.js";
import { reconcileCreationSource } from "./creation-source.js";
import { projectCreations as project } from "./creation-projector.js";
import {
  attachCreation,
  isLeafCreation as leafCreation,
} from "./creation-geometry.js";
import {
  heldCreation, reviewCreationScope as requireScope, reviewRetainedCreationPlacement,
} from "./creation-queries.js";
import { setCreationVisibility as setVisibility } from "./creation-visibility.js";
import { validateDisplayHolds } from "./display-slot.js";
// SPDX-License-Identifier: MPL-2.0
import {validateContainerRecord} from "./container-edge.js";
import { validateSourceEdgeHold } from "./source-edge.js";
import { creationExtent } from "./creation-extent.js";
// Isolated creation-ownership experiment. A birth can be inactive while text
// from an independent operation still needs a minimal grammatical container.
import { predecessor } from "./draft.js";
import { isImmutable } from "./immutable.js";
const checkedCreations = new WeakMap();
const topology = creationExtent;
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
  if (!["insert", "listEnter", "proseEnter"].includes(intent.kind)) return;
  const gap = intent.at,
    id =
      gap?.codec === 3
        ? state.boundaries[gap.boundary]?.block
        : state.replicas[gap?.text]?.owner;
  const n = state.nodes[id],
    r = n?.creation && state.creations[n.creation];
  if (!r || !n.creationHidden) return;
  requireScope(state, r, host.fail);
  topology(state, r, host.fail);
  // Only a known retained target and its grammatical ancestors are revived.
  // The original pasted characters remain erased, and unrelated media stays hidden.
  for (const key of intent.kind === "listEnter"
    ? r.members
    : [...new Set([r.root, r.children[0], id].filter(Boolean))])
    setVisibility(state, key, true, host);
  const children = r.children.filter((key) => state.nodes[key].live);
  if (!leafCreation(r))
    host.write("nodes")[r.root] = { ...state.nodes[r.root], children };
  attachCreation(state, r, host);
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
  const stable = isImmutable(records) && isImmutable(state.nodes);
  if (stable && checkedCreations.get(records) === state.nodes) return;
  reviewCreationOwnership(state, records, creationOwnershipReview);
  if (stable) checkedCreations.set(records, state.nodes);
}

export { creationGapAfterStart } from "./creation-queries.js";

// Visibility of a retained, inactive birth is derived from its unjoined
// partitions. A rendered join may hide a live independent cut; do not use that
// rendered view as the source for creation visibility decisions.
export function creationRequiresJoinExpansion(state) {
  return state.joinProjection.some(({ boundary }) => {
    const join = state.listJoins[boundary],
      family = join?.creator && state.listFamilies[join.creator.family];
    const key = state.nodes[family?.source ?? join?.right]?.creation,
      r = key && state.creations[key];
    return r && !r.active && !heldCreation(r);
  });
}
