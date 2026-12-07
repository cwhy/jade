import {
  creationRecords,
  reviewCreationOwnership,
} from "./creation-validation.js";
import { executeCreationActivity } from "./creation-activity.js";
import {
  attachCreation,
  detachCreation as detach,
  isLeafCreation as leafCreation,
} from "./creation-geometry.js";
import {
  heldCreation, reviewCreationScope as requireScope, reviewRetainedCreationPlacement,
} from "./creation-queries.js";
import { setCreationVisibility as setVisibility } from "./creation-visibility.js";
import { contentRetirement } from "./retained-access.js";
import {syncDisplayHolds,validateDisplayHolds} from './display-slot.js';
// SPDX-License-Identifier: MPL-2.0
import {validateContainerRecord} from "./container-edge.js";
import {validateSourceEdgeHold,syncSourceEdgeHold} from "./source-edge.js";
import { creationExtent } from "./creation-extent.js";
import {
  suspendCreationPlacements,
  resumeCreationPlacements,
} from "./creation-placement-projection.js";
// Isolated creation-ownership experiment. A birth can be inactive while text
// from an independent operation still needs a minimal grammatical container.
import { predecessor } from "./draft.js";
import { changedKeys } from "./changed-keys.js";
import { isImmutable } from "./immutable.js";
const checkedCreations = new WeakMap();
const dependencyCache = new WeakMap();
const sameIds = (a, b) =>
  a.length === b.length && a.every((id, i) => id === b[i]);
const blocked = (n) =>
  !n || contentRetirement(n);
export function registerCreation(state, record, { write }) {
  if (state.creations[record.id]) throw Error("Reused creation identity");
  write("creations")[record.id] = { ...record, active: true };
  for (const id of record.members)
    write("nodes")[id] = { ...state.nodes[id], creation: record.id };
}
const topology = creationExtent;
export { attachCreation, reviveCreationBoundary } from "./creation-geometry.js";
// Canonical activation is distinct from materialized source and content state.
export { heldCreation } from "./creation-queries.js";
export function reconcileCreationContent(state, id, host) {
  let r = state.creations[id],
    desired = r.active || heldCreation(r);
  if (r.contentApplied === desired) return;
  // Deactivating a pasted attachment must not erase a later sizing edit. This
  // also applies when the last independent placement hold is being released.
  if (!desired && r.members.some((key) => state.nodes[key]?.imageSizeOwner))
    throw host.fail(
      "Pasted image was resized; Undo cannot remove that contribution",
    );
  requireScope(state, r, host.fail);
  if (desired) {
    syncSourceEdgeHold(state,r,true,host);
    syncDisplayHolds(state,state.creations[id],true,host);
    r=state.creations[id];
    for (const key of r.members) setVisibility(state, key, true, host);
    if (!leafCreation(r))
      host.write("nodes")[r.root] = {
        ...state.nodes[r.root],
        children: topology(state, r, host.fail).children,
      };
    attachCreation(state, r, host);
  }
  const inverse = host.execute(
    r.contentInverse,
    `${host.action}:content:${id}`,
  );
  host.write("creations")[id] = {
    ...state.creations[id],
    contentApplied: desired,
    contentInverse: inverse,
  };
}
function reconcileCreationSource(state, id, host) {
  let r = state.creations[id];
  if (r.sourceApplied === r.active) return;
  // Source layout has its own activation. Holding the item cannot hold a cut.
  // An unchanged source inverse needs no placement/visibility manipulation.
  if (!r.sourceInverse.intents.length) {
    host.write("creations")[id] = { ...r, sourceApplied: r.active };
    return;
  }
  requireScope(state, r, host.fail);
  const placements = suspendCreationPlacements(state, host);
  detach(state, r, host);
  const inverse = host.execute(r.sourceInverse, `${host.action}:source:${id}`);
  r = {
    ...state.creations[id],
    sourceApplied: r.active,
    sourceInverse: inverse,
  };
  host.write("creations")[id] = r;
  if (r.active || heldCreation(r)) attachCreation(state, r, host);
  resumeCreationPlacements(state, placements, host);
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
    reconcileSource: (id, action) => reconcileCreationSource(state, id, { ...host, action }),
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
function affectedCreations(state) {
  const base = predecessor(state);
  // With unchanged topology and birth/cut ownership, only a replica whose text
  // changed can alter dependent visibility. Immutable identities prove this;
  // decoded/mutable states or any structural change use the complete fallback.
  if (
    base &&
    isImmutable(base) &&
    state.nodes === base.nodes &&
    state.creations === base.creations &&
    state.listFamilies === base.listFamilies
  ) {
    const ids = new Set();
    for (const key of changedKeys(base.replicas, state.replicas)) {
      for (const replica of [base.replicas[key], state.replicas[key]]) {
        const id = state.nodes[replica?.owner]?.creation;
        if (id) ids.add(id);
      }
    }
    return [...ids].map((id) => state.creations[id]).filter(Boolean);
  }
  return Object.values(state.creations || {});
}
function boundaryDependencies(creations) {
  const cached = dependencyCache.get(creations);
  if (cached) return cached;
  const dependents = new Map();
  for (const dependent of Object.values(creations)) {
    const anchor = dependent.boundary?.anchor;
    if (!anchor) continue;
    if (!dependents.has(anchor)) dependents.set(anchor, []);
    dependents.get(anchor).push(dependent.root);
  }
  if (isImmutable(creations)) dependencyCache.set(creations, dependents);
  return dependents;
}
export function projectCreations(state, host) {
  const dependents = boundaryDependencies(state.creations);
  // Boundary dependencies point only to earlier births. Resolve children first
  // so Undo of the last dependent hides its now-unneeded anchor in this pass.
  for (let r of affectedCreations(state).slice().reverse()) {
    if (r.contentApplied !== (r.active || heldCreation(r)))
      reconcileCreationContent(state, r.id, host);
    r = state.creations[r.id];
    if (r.active || heldCreation(r)) continue;
    // Destructive operations own their retirement; this projector never revives
    // their contents or rewrites their cell/row ownership tokens.
    if (
      !state.nodes[r.scope]?.live ||
      (state.nodes[r.scope].clearOwner ?? null) !== r.clearOwner ||
      r.members.some((id) => blocked(state.nodes[id]))
    )
      continue;
    requireScope(state, r, host.fail);
    const { f, members, children, cutMembers } = topology(state, r, host.fail);
    const keep = new Set(
      members.filter((id) => {
        const n = state.nodes[id];
        return (
          (n.text && state.replicas[n.text].length > 0) ||
          (n.type === "code" &&
            n.codeLanguages?.layers.some((layer) => layer.active)) ||
          (dependents.get(id) || []).some((root) => state.nodes[root]?.live)
        );
      }),
    );
    const cuts = f && Object.values(f.cuts).some((c) => c.active);
    if (cuts) for (const id of cutMembers) keep.add(id);
    if (keep.size) {
      keep.add(r.root);
      if (children[0]) keep.add(children[0]);
    }
    for (const id of members) {
      const n = state.nodes[id];
      if (n.creation !== r.id)
        host.write("nodes")[id] = { ...n, creation: r.id };
      // Inactive generated child lists are ordinary family tombstones, not birth
      // nodes. Do not give them a different retirement/activation lifecycle.
      if (id === f?.childList && !n.live && !keep.has(id)) continue;
      setVisibility(state, id, keep.has(id), host);
    }
    const visibleChildren = children.filter((id) => keep.has(id)),
      root = state.nodes[r.root];
    if (!leafCreation(r) && !sameIds(root.children, visibleChildren))
      host.write("nodes")[r.root] = { ...root, children: visibleChildren };
    if (keep.size) attachCreation(state, r, host);
    else detach(state, r, host);
    syncSourceEdgeHold(state,state.creations[r.id],keep.size>0,host);
    syncDisplayHolds(state,state.creations[r.id],keep.size>0,host);
  }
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
