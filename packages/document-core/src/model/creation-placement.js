// SPDX-License-Identifier: MPL-2.0
import {
  orderedCreationPlacements,
  placementSubject,
  requiredCreationPlacements,
} from "./creation-placement-model.js";
import {
  beginCreationPlacement as begin,
  finishCreationPlacement as finish,
  executeCreationPlacementActive as activate,
} from "./creation-placement-lifecycle.js";
import {
  reconcileCreationContent,
  heldCreation,
} from "./creation-lifecycle.js";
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
export function validateCreationPlacements(state) {
  if (!state.creationPlacements || typeof state.creationPlacements !== "object")
    throw Error("Missing creation placements");
  const seen = new Set(),
    ordinals = new Set(),
    required = new Set(requiredCreationPlacements(state).map((p) => p.id));
  for (const p of orderedCreationPlacements(state)) {
    const id = p.id;
    if (
      state.creationPlacements[id] !== p ||
      !Number.isSafeInteger(p.acceptedAt) ||
      p.acceptedAt < 1 ||
      p.acceptedAt > state.revision ||
      ordinals.has(p.acceptedAt)
    )
      throw Error("Invalid placement acceptance order");
    ordinals.add(p.acceptedAt);
    if (
      p.id !== id ||
      typeof p.active !== "boolean" ||
      typeof p.projected !== "boolean" ||
      p.projected !== required.has(id) ||
      !Array.isArray(p.creations) ||
      p.creations.length !== 1 ||
      new Set(p.creations).size !== p.creations.length ||
      !p.inverse
    )
      throw Error("Invalid creation placement");
    if (p.predecessor !== p.intent?.basis)
      throw Error("Placement destination basis changed");
    if (
      p.predecessor !== null &&
      (!seen.has(p.predecessor) ||
        placementSubject(state.creationPlacements[p.predecessor]) !==
          placementSubject(p))
    )
      throw Error("Invalid accepted placement predecessor");
    const paragraph = p.intent?.kind === "creationParagraphExit";
    if (
      p.intent?.creation !== p.creations[0] ||
      (paragraph
        ? state.creations[p.creations[0]]?.kind !== "paragraph" ||
          state.nodes[p.intent.root]?.type !== "paragraph" ||
          !["doc", "cell", "list_item"].includes(
            state.nodes[p.destination]?.type,
          ) ||
          (p.boundaryInverse !== null &&
            p.boundaryInverse?.kind !== "listHoldActive")
        : p.intent?.kind !== "creationItemMove" ||
          p.intent.root !== state.creations[p.creations[0]]?.root ||
          typeof p.intent.outdent !== "boolean")
    )
      throw Error("Invalid accepted placement intent");
    seen.add(id);
    for (const key of p.creations)
      if (state.creations[key]?.holds[id] !== p.active)
        throw Error("Mismatched creation placement dependency");
  }
  for (const r of Object.values(state.creations)) {
    if (
      typeof r.contentApplied !== "boolean" ||
      typeof r.sourceApplied !== "boolean" ||
      !r.contentInverse ||
      !r.sourceInverse ||
      !r.holds ||
      typeof r.holds !== "object" ||
      r.sourceApplied !== r.active ||
      r.contentApplied !== (r.active || heldCreation(r))
    )
      throw Error("Invalid creation topology lifetime");
    for (const [id, active] of Object.entries(r.holds))
      if (
        typeof active !== "boolean" ||
        !state.creationPlacements[id]?.creations.includes(r.id) ||
        state.creationPlacements[id].active !== active
      )
        throw Error("Unknown creation placement dependency");
  }
}
