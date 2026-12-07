// SPDX-License-Identifier: MPL-2.0
import { members } from "./boundary-order-query.js";
import type { CutLink, ErasureHead } from "./boundary-order-query.js";
import type { StableGap, TextPoint } from "../types/selection.js";
import type { BlockId } from "../types/text.js";
export interface StructuralBoundary extends TextPoint {
  readonly ordinal: number;
  readonly edge?: "start" | "end";
  readonly retiredBy?: string;
  readonly listAffinity?: Readonly<Record<string, "left" | "right">>;
}
interface ErasureRecord extends ErasureHead {
  readonly length: number;
}
interface BoundaryWriteTables {
  boundaries: Record<string, StructuralBoundary>;
  boundaryOrder: string[];
  cutLinks: CutLink[];
  erasures: Record<string, ErasureRecord>;
}
export interface BoundaryRecordingRead {
  readonly boundaries: Readonly<BoundaryWriteTables["boundaries"]>;
  readonly boundaryOrder: readonly string[];
  readonly cutLinks: readonly CutLink[];
  readonly erasures: Readonly<BoundaryWriteTables["erasures"]>;
}
export type BoundaryRecordingWrite<
  Fields extends keyof BoundaryWriteTables = keyof BoundaryWriteTables,
> = <K extends Fields>(field: K) => BoundaryWriteTables[K];
// Recording mutates only these ledgers through the caller's staged write port.
// The input is a working capability; unknown checkpoint admission stays separate.
export function recordBoundary(
  state: Pick<BoundaryRecordingRead, "boundaries" | "boundaryOrder">,
  id: string,
  block: BlockId,
  offset: number,
  write: BoundaryRecordingWrite<"boundaries" | "boundaryOrder">,
): Extract<StableGap, { readonly codec: 3 }> {
  if (state.boundaries[id]) throw Error("Boundary identity reused");
  const ordinal = state.boundaryOrder.length;
  write("boundaryOrder").push(id);
  write("boundaries")[id] = { block, offset, ordinal };
  return { codec: 3, boundary: id };
}
export function recordErasureBoundary(
  state: BoundaryRecordingRead,
  key: string,
  id: string,
  at: number,
  write: BoundaryRecordingWrite<"boundaries" | "cutLinks" | "erasures">,
): void {
  const entry = state.erasures[key],
    cut = state.boundaries[id];
  if (!entry || !cut || at < 0 || at > entry.length)
    throw Error("Invalid erased boundary origin");
  const prior = members(state, entry);
  if (prior.some(([ordinal]) => ordinal === cut.ordinal)) return;
  // Keep the authored relationship even if later Undo collapses these offsets.
  for (const [ordinal, position] of prior) {
    if (position === at) continue;
    const other = state.boundaryOrder[ordinal],
      before = other === undefined ? undefined : state.boundaries[other],
      side = position < at ? "left" : "right";
    if (other === undefined || !before)
      throw Error("Invalid erased boundary identity");
    write("boundaries")[other] = {
      ...before,
      listAffinity: { ...before.listAffinity, [id]: side },
    };
    const current = state.boundaries[id];
    if (!current) throw Error("Invalid erased boundary identity");
    write("boundaries")[id] = {
      ...current,
      listAffinity: {
        ...current.listAffinity,
        [other]: side === "left" ? "right" : "left",
      },
    };
  }
  const head = state.cutLinks.length;
  write("cutLinks").push({ previous: entry.head, ordinal: cut.ordinal, at });
  write("erasures")[key] = { ...entry, head };
}

export function clearRecordedErasure(
  state: Pick<BoundaryRecordingRead, "erasures">,
  key: string,
  write: BoundaryRecordingWrite<"erasures">,
): void {
  if (Object.hasOwn(state.erasures, key)) delete write("erasures")[key];
}

// Publish structural starts after repartition. Inactive cuts keep their retained
// positions but lose the structural edge; independent marker metadata survives.
export function publishBoundaryStarts(
  state: Pick<BoundaryRecordingRead, "boundaries">,
  cuts: Readonly<
    Record<string, { readonly id: string; readonly marker: string }>
  >,
  activeBlocks: ReadonlyMap<string, BlockId>,
  write: BoundaryRecordingWrite<"boundaries">,
  fail: (message: string) => Error,
  missingMessage = "Partition marker left its lineage",
): void {
  for (const cut of Object.values(cuts)) {
    const retained = state.boundaries[cut.marker];
    if (!retained) throw fail(missingMessage);
    const { edge, ...marker } = retained;
    const activeBlock = activeBlocks.get(cut.id);
    write("boundaries")[cut.marker] =
      activeBlock === undefined
        ? marker
        : { ...marker, block: activeBlock, offset: 0, edge: "start" };
  }
}
