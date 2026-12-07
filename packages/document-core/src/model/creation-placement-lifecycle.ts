// SPDX-License-Identifier: MPL-2.0
import {
  creationPlacementPath,
  orderedCreationPlacements,
  placementSubject,
  requiredCreationPlacements,
  suspendCreationPlacements,
  resumeCreationPlacements,
} from "./creation-placement-model.js";
import { currentCreation } from "./creation-content.js";
import { paragraphCreation } from "./creation-queries.js";
import { treeParent } from "./tree.js";
import type { BoundaryHoldActive } from "./boundary-retention-state.js";
import type {
  CreationPlacementDetails,
  CreationPlacementState,
  CreationPlacementIntent,
  CreationPlacementHost,
  CreationProjectionHost,
  PreparedPlacement,
  PlacementInverse,
  CreationPlacementActive,
} from "./creation-placement-state.js";
function setCreationHold<ContentInverse extends NonNullable<unknown>>(
  state: Pick<CreationPlacementState<ContentInverse>, "creations">,
  creation: string,
  placement: string,
  active: boolean,
  host: Pick<CreationPlacementHost<NoInfer<ContentInverse>>, "write" | "fail">,
): void {
  const record = currentCreation(state, creation, host.fail);
  host.write("creations")[creation] = {
    ...record,
    holds: { ...record.holds, [placement]: active },
  };
}

export function beginCreationPlacement<
  ContentInverse extends NonNullable<unknown>,
>(
  state: CreationPlacementState<ContentInverse>,
  intent: CreationPlacementIntent,
  action: string,
  host: CreationPlacementHost<NoInfer<ContentInverse>>,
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
  const creations: readonly [string] = [r.id];
  const { records, required } = creationPlacementPath(state, {
    subject: placementSubject({ creations, intent }),
    basis: intent.basis,
  });
  // Both paths select from the same acceptance order before any writes.
  const path = records.some((p) => p.projected !== required.has(p.id))
    ? records.filter((p) => required.has(p.id))
    : null;
  if (path) suspendCreationPlacements(state, host);
  setCreationHold(state, r.id, action, true, host);
  host.reconcileCreation(r.id, action);
  if (path) resumeCreationPlacements(state, path, host);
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
  return { id: action, intent, creations, boundaryInverse };
}
export function finishCreationPlacement(
  state: Pick<CreationPlacementState, "nodes" | "revision">,
  held: PreparedPlacement,
  inverse: PlacementInverse,
  host: Pick<CreationProjectionHost, "fail" | "write">,
): CreationPlacementActive {
  const { id, intent, creations, boundaryInverse } = held;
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
export function executeCreationPlacementActive<
  ContentInverse extends NonNullable<unknown>,
>(
  state: CreationPlacementState<ContentInverse>,
  intent: CreationPlacementActive,
  action: string,
  host: CreationPlacementHost<NoInfer<ContentInverse>>,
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
  setCreationHold(state, creation, p.id, intent.active, host);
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
