// SPDX-License-Identifier: MPL-2.0
import { validateSourceEdge } from "./source-edge-query.js";
import type { SourceBoundaryState, SourceEdge } from "./source-edge-query.js";
import type {
  BoundaryHoldHost,
  ExecuteBoundaryHold,
  RetainedBoundaryHold,
  SourceHoldRecord,
  DisplayBoundaryHolds,
  DisplayHoldRecord,
  DisplayHoldSlot,
  SourceHoldAdmission,
} from "./boundary-hold-state.js";
function fail(message: string): never {
  throw Error("Source boundary: " + message);
}
function record(input: unknown): Record<string, unknown> | undefined {
  return input !== null && typeof input === "object" && !Array.isArray(input)
    ? (input as Record<string, unknown>)
    : undefined;
}
export function holdSourceEdge(
  state: SourceBoundaryState,
  edge: SourceEdge,
  action: string,
  host: Pick<BoundaryHoldHost, "execute">,
): RetainedBoundaryHold | null {
  const family = validateSourceEdge(state, edge);
  if (edge.cut === null) return null;
  if (!family) fail("unknown retained cut");
  return {
    active: true,
    inverse: host.execute(
      { kind: "listHold", family: family.id, boundary: edge.cut },
      action + ":source-edge",
    ),
  };
}
// Source and display holds share activity/inverse pairing and no-op identity.
function setHoldActive(
  hold: RetainedBoundaryHold,
  active: boolean,
  action: string,
  execute: ExecuteBoundaryHold,
): RetainedBoundaryHold {
  if (hold.active === active) return hold;
  return hold.active
    ? { active: false, inverse: execute(hold.inverse, action) }
    : { active: true, inverse: execute(hold.inverse, action) };
}
export function syncSourceEdgeHold(
  record: SourceHoldRecord,
  active: boolean,
  host: BoundaryHoldHost,
): void {
  const hold = record.boundaryHold;
  if (!hold || hold.active === active) return;
  const next = setHoldActive(
    hold,
    active,
    host.action + ":source-edge:" + record.id,
    host.execute,
  );
  host.updateCreation(record.id, { boundaryHold: next });
}
export function holdDisplaySlot(
  state: SourceBoundaryState,
  slot: DisplayHoldSlot | null | undefined,
  action: string,
  host: Pick<BoundaryHoldHost, "execute">,
): DisplayBoundaryHolds | null {
  if (!slot) return null;
  const holds: Partial<Record<"previous" | "next", RetainedBoundaryHold>> = {};
  for (const key of ["previous", "next"] as const) {
    const edge = slot[key]?.edge;
    if (!edge) continue;
    const hold = holdSourceEdge(state, edge, `${action}:display-${key}`, host);
    if (hold) holds[key] = hold;
  }
  return Object.keys(holds).length ? holds : null;
}
export function syncDisplayHolds(
  record: DisplayHoldRecord,
  active: boolean,
  host: BoundaryHoldHost,
): void {
  if (!record.displayHolds) return;
  const holds = { ...record.displayHolds };
  let changed = false;
  // Preserve the recorded enumeration order when executing inverse commands.
  for (const [key, hold] of Object.entries(holds)) {
    if (key !== "previous" && key !== "next")
      throw Error("Display boundary: unknown observed fence");
    if (!hold || hold.active === active) continue;
    holds[key] = setHoldActive(
      hold,
      active,
      `${host.action}:display-${key}:${record.id}`,
      host.execute,
    );
    changed = true;
  }
  if (changed) host.updateCreation(record.id, { displayHolds: holds });
}
export function validateSourceEdgeHold(
  state: SourceBoundaryState,
  input: SourceHoldAdmission,
): void {
  const unknownEdge = input.boundary?.sourceEdge,
    unknownHold = input.boundaryHold;
  if (!unknownEdge) {
    if (unknownHold) fail("hold has no source fence");
    return;
  }
  const family = validateSourceEdge(state, unknownEdge, input.boundary?.anchor);
  // validateSourceEdge certifies the unknown record's source/cut shape and identity.
  const edge = unknownEdge as SourceEdge;
  if (edge.cut === null) {
    if (unknownHold) fail("exterior source needs no cut hold");
    return;
  }
  const hold = record(unknownHold),
    inverse = record(hold?.inverse),
    target = input.id + ":source-edge";
  if (
    !hold ||
    typeof hold.active !== "boolean" ||
    inverse?.kind !== "listHoldActive" ||
    !family ||
    inverse.family !== family.id ||
    inverse.boundary !== edge.cut ||
    inverse.target !== target ||
    inverse.active !== !hold.active ||
    family.cuts[edge.cut]?.holds?.find((h) => h.id === target)?.active !==
      hold.active
  )
    fail("inconsistent fence ownership");
}
