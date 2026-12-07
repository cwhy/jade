// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
import type {
  BoundaryRetentionState,
  BoundaryRetentionHost,
  BoundaryActive,
  HoldBoundary,
  BoundaryHoldActive,
  ProjectBoundary,
} from "./boundary-retention-state.js";
import { changeLayers } from "./contribution-layers.js";

// Visible prose may use a retained list partition; the cut owns its paragraph ID.
export function paragraphForEnter(
  state: BoundaryRetentionState,
  action: string,
): BlockId {
  for (const family of Object.values(state.listFamilies)) {
    const cut = family.cuts[`${action}:cut`];
    if (cut) return cut.block;
  }
  throw Error("Enter has no retained paragraph boundary");
}

// Creator activity and other operations' retention are independent contributions.
export function executeBoundaryActivity(
  state: BoundaryRetentionState,
  intent: BoundaryActive,
  host: BoundaryRetentionHost,
  project: ProjectBoundary,
): BoundaryActive {
  const original = state.listFamilies[intent.family],
    cut = original?.cuts[intent.boundary];
  if (!cut || cut.ownerActive === undefined) return project(intent);
  if (cut.ownerActive === intent.active)
    throw host.fail("List boundary ownership changed");
  const effective = intent.active || cut.holds.some((hold) => hold.active);
  if (effective !== cut.active) project({ ...intent, active: effective });
  const family = structuredClone(state.listFamilies[intent.family]),
    current = family?.cuts[intent.boundary];
  if (!family || !current || current.ownerActive === undefined)
    throw host.fail("Retained boundary ownership changed");
  host.write("listFamilies")[family.id] = {
    ...family,
    cuts: {
      ...family.cuts,
      [intent.boundary]: { ...current, ownerActive: intent.active },
    },
  };
  return { ...intent, active: !intent.active };
}
export function executeBoundaryHold(
  state: BoundaryRetentionState,
  intent: HoldBoundary | BoundaryHoldActive,
  action: string,
  host: BoundaryRetentionHost,
  project: ProjectBoundary,
): BoundaryHoldActive {
  const original = state.listFamilies[intent.family],
    cut = original?.cuts[intent.boundary];
  if (
    !original ||
    !cut ||
    (typeof cut.wrapper !== "string" &&
      original.kind !== "prose" &&
      original.kind !== "flow")
  )
    throw host.fail("Unknown retained list boundary");
  const owner = cut.ownerActive ?? cut.active,
    target = intent.kind === "listHold" ? action : intent.target,
    holds = changeLayers(
      structuredClone(cut.holds || []),
      intent.kind === "listHold"
        ? { kind: "add", layer: { id: target, active: true } }
        : { kind: "toggle", target, active: intent.active },
      host.fail,
      { reused: "Repeated list hold", changed: "List hold activity changed" },
    );
  const effective = owner || holds.some((hold) => hold.active);
  if (effective !== cut.active)
    project({
      kind: "listBoundaryActive",
      family: original.id,
      boundary: cut.id,
      active: effective,
    });
  const family = structuredClone(state.listFamilies[original.id]),
    current = family?.cuts[cut.id];
  if (!family || !current) throw host.fail("Unknown retained list boundary");
  host.write("listFamilies")[family.id] = {
    ...family,
    cuts: {
      ...family.cuts,
      [cut.id]: { ...current, ownerActive: owner, holds },
    },
  };
  return {
    kind: "listHoldActive",
    family: family.id,
    boundary: cut.id,
    target,
    active: intent.kind === "listHold" ? false : !intent.active,
  };
}
