// SPDX-License-Identifier: MPL-2.0
import { withTreeParents } from "./tree.js";
import { restoreCreatedWrapper } from "./creation-queries.js";
import { paragraphExitSteps } from "./paragraph-exit.js";
import { creationItemSteps } from "./item-placement.js";
import type { StructuralCommandBatch } from "../types/commands.js";
import type {
  PlacementInverse,
  CreationPlacementRecord,
  CreationPlacementIntent,
  CreationPlacementRegistry,
  CreationProjectionState,
  PlacementSubject,
  PlacementPathRecord,
  PlacementOverride,
  CreationProjectionHost,
  PlacementBoundaryIntent,
  ResolvePlacementGap,
} from "./creation-placement-state.js";
export function orderedCreationPlacements<
  P extends Pick<CreationPlacementRecord, "acceptedAt">,
>(state: CreationPlacementRegistry<P>): readonly P[] {
  return Object.values(state.creationPlacements).sort(
    (a, b) => a.acceptedAt - b.acceptedAt,
  );
}
export const placementSubject = (p: PlacementSubject): string =>
  JSON.stringify(
    p.intent?.kind === "creationParagraphExit"
      ? ["paragraph", p.creations[0], p.intent.root]
      : ["item", p.creations[0]],
  );
export function creationPlacementPath<P extends PlacementPathRecord>(
  state: CreationPlacementRegistry<P>,
  override: PlacementOverride | null = null,
): {
  readonly records: readonly P[];
  readonly required: ReadonlySet<string>;
} {
  const records = orderedCreationPlacements(state),
    latest = new Map<string, string>(),
    needed = new Set<string>();
  for (const p of records) if (p.active) latest.set(placementSubject(p), p.id);
  if (override) {
    const subject =
      override.subject ?? JSON.stringify(["item", override.creation]);
    if (override.basis === null) latest.delete(subject);
    else latest.set(subject, override.basis);
  }
  function include(id: string): void {
    if (needed.has(id)) return;
    const p = Object.hasOwn(state.creationPlacements, id)
      ? state.creationPlacements[id]
      : undefined;
    if (!p) throw Error("Missing accepted placement predecessor");
    needed.add(id);
    if (p.predecessor !== null) include(p.predecessor);
  }
  for (const id of latest.values()) include(id);
  return { records, required: needed };
}
export function requiredCreationPlacements<P extends PlacementPathRecord>(
  state: CreationPlacementRegistry<P>,
  override: PlacementOverride | null = null,
): readonly P[] {
  const { records, required } = creationPlacementPath(state, override);
  return records.filter((p) => required.has(p.id));
}
function currentRecord(
  state: CreationPlacementRegistry,
  id: string,
): CreationPlacementRecord {
  const record = state.creationPlacements[id];
  if (!record) throw Error("Missing accepted placement record");
  return record;
}
function restorePlacementInverse(
  state: CreationProjectionState,
  inverse: PlacementInverse,
  creations: readonly string[],
  fail: (message: string) => Error,
): PlacementInverse {
  if (inverse.kind === "batch")
    return {
      ...inverse,
      intents: inverse.intents.map((i) =>
        restorePlacementInverse(state, i, creations, fail),
      ),
    };
  return inverse.mode === "wrap"
    ? restoreCreatedWrapper(state, inverse, creations, fail)
    : inverse;
}
export function suspendCreationPlacements(
  state: CreationProjectionState,
  host: CreationProjectionHost,
): readonly CreationPlacementRecord[] {
  const projected = orderedCreationPlacements(state).filter((p) => p.projected);
  withTreeParents(state, () => {
    for (const p of projected.toReversed()) {
      const inverse = restorePlacementInverse(
        state,
        p.inverse,
        p.creations,
        host.fail,
      );
      host.execute(inverse, p.id + ":suspend");
    }
  });
  for (const p of projected)
    host.write("creationPlacements")[p.id] = {
      ...currentRecord(state, p.id),
      projected: false,
    };
  return projected;
}
export function creationPlacementSteps(
  state: Pick<CreationProjectionState, "nodes" | "creations">,
  intent: CreationPlacementIntent,
  action: string,
  fail: CreationProjectionHost["fail"],
  revive = false,
): StructuralCommandBatch {
  return intent.kind === "creationParagraphExit"
    ? paragraphExitSteps(state, intent, action, fail, revive)
    : creationItemSteps(state, intent, action, fail, revive);
}

export function resumeCreationPlacements(
  state: CreationProjectionState,
  path: readonly CreationPlacementRecord[],
  host: CreationProjectionHost,
): void {
  withTreeParents(state, () => {
    for (const p of path) {
      const steps = creationPlacementSteps(
        state,
        p.intent,
        p.id,
        host.fail,
        true,
      );
      const inverse = host.execute(steps, p.id);
      host.write("creationPlacements")[p.id] = {
        ...currentRecord(state, p.id),
        projected: true,
        inverse,
      };
    }
  });
}
export function placementBoundaryPath(
  state: CreationProjectionState,
  intent: PlacementBoundaryIntent,
  resolve: ResolvePlacementGap,
): readonly CreationPlacementRecord[] | null {
  const path = orderedCreationPlacements(state).filter((p) => p.projected);
  if (!path.length) return null;
  const block = intent.at ? resolve(intent.at).block : null;
  const family = intent.family
    ? state.listFamilies[intent.family]
    : Object.values(state.listFamilies).find(
        (f) => block !== null && f.layout.blocks.includes(block),
      );
  if (family?.kind) return null;
  const source = family?.source ?? block;
  const creation = source === null ? undefined : state.nodes[source]?.creation;
  if (!creation) return null;
  return path.some((p) => p.creations.includes(creation)) ? path : null;
}
