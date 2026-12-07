// SPDX-License-Identifier: MPL-2.0
import {
  orderedCreationPlacements,
  placementSubject,
  requiredCreationPlacements,
  suspendCreationPlacements,
  resumeCreationPlacements,
} from "./creation-placement-model.js";
import { paragraphCreation } from "./creation-queries.js";
import { treeParent } from "./tree.js";
import type { BoundaryHoldActive } from "./boundary-retention-state.js";
import type {
  CreationPlacementDetails,
  CreationPlacementState,
  CreationPlacementIntent,
  CreationPlacementHost,
  PreparedPlacement,
  PlacementInverse,
  CreationPlacementActive,
} from "./creation-placement-state.js";
export function beginCreationPlacement(
  state: CreationPlacementState,
  intent: CreationPlacementIntent,
  action: string,
  host: CreationPlacementHost,
): PreparedPlacement {
  const paragraph = intent.kind === "creationParagraphExit";
  const r = state.creations[intent.creation];
  if (
    !r ||
    (paragraph
      ? paragraphCreation(state, intent.root)?.id !== r.id
      : r.root !== intent.root || typeof intent.outdent !== "boolean") ||
    !(
      intent.basis === null ||
      (state.creationPlacements[intent.basis]?.creations[0] === r.id &&
        (!paragraph ||
          state.creationPlacements[intent.basis]?.intent.root === intent.root))
    )
  )
    throw host.fail("Unknown whole-item birth");
  const before = orderedCreationPlacements(state)
      .filter((p) => p.projected)
      .map((p) => p.id),
    path = requiredCreationPlacements(state, {
      creation: r.id,
      subject: placementSubject({ creations: [r.id], intent }),
      basis: intent.basis,
    });
  const rebase =
    before.length !== path.length || before.some((id, i) => id !== path[i]?.id);
  if (rebase) suspendCreationPlacements(state, host);
  const creations: readonly [string] = [r.id];
  host.setCreationHold(r.id, action, true);
  host.reconcileCreation(r.id, action);
  if (rebase) resumeCreationPlacements(state, path, host);
  let boundaryInverse: BoundaryHoldActive | null = null;
  if (paragraph) {
    const family = Object.values(state.listFamilies).find((f) =>
      Object.values(f.cuts).some((c) => c.block === intent.root),
    );
    const cut =
      family && Object.values(family.cuts).find((c) => c.block === intent.root);
    if (cut)
      boundaryInverse = host.execute(
        { kind: "listHold", family: family.id, boundary: cut.id },
        action + ":boundary",
      );
  }
  return { creations, boundaryInverse };
}
export function finishCreationPlacement(
  state: CreationPlacementState,
  id: string,
  held: PreparedPlacement,
  intent: CreationPlacementIntent,
  inverse: PlacementInverse,
  host: CreationPlacementHost,
): CreationPlacementActive {
  const { creations, boundaryInverse } = held;
  const predecessor = intent.basis;
  let details: CreationPlacementDetails;
  if (intent.kind === "creationParagraphExit") {
    const parent = treeParent(state, intent.root);
    if (!parent) throw host.fail("Missing paragraph placement parent");
    details = { destination: parent.id, boundaryInverse, intent };
  } else details = { intent };
  host.write("creationPlacements")[id] = {
    id,
    creations,
    acceptedAt: state.revision + 1,
    active: true,
    projected: true,
    predecessor,
    ...details,
    inverse,
  };
  return { kind: "creationPlacementActive", placement: id, active: false };
}
export function executeCreationPlacementActive(
  state: CreationPlacementState,
  intent: CreationPlacementActive,
  action: string,
  host: CreationPlacementHost,
): CreationPlacementActive {
  const p = state.creationPlacements[intent.placement];
  if (!p || p.active === intent.active)
    throw host.fail("Creation placement ownership changed");
  const previous = orderedCreationPlacements(state)
    .filter((p) => p.projected)
    .map((p) => p.id);
  host.write("creationPlacements")[p.id] = { ...p, active: intent.active };
  const required = requiredCreationPlacements(state),
    same =
      previous.length === required.length &&
      previous.every((id, i) => id === required[i]?.id);
  // If a later move still selects this exact path, changing an earlier actor's
  // activity must not touch geometry or interpret the later direction again.
  if (!same) suspendCreationPlacements(state, host);
  const creation = p.creations[0];
  host.setCreationHold(creation, p.id, intent.active);
  if (intent.active) host.reconcileCreation(creation, action);
  if (p.boundaryInverse) {
    const boundaryInverse = host.execute(
      p.boundaryInverse,
      action + ":boundary",
    );
    const current = state.creationPlacements[p.id];
    if (
      !current ||
      current.intent.kind !== "creationParagraphExit" ||
      current.destination === undefined
    )
      throw host.fail("Missing paragraph placement during boundary update");
    host.write("creationPlacements")[p.id] = {
      ...current,
      intent: current.intent,
      destination: current.destination,
      boundaryInverse,
    };
  }
  if (!same) resumeCreationPlacements(state, required, host);
  return { ...intent, active: !intent.active };
}
