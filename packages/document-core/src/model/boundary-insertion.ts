// SPDX-License-Identifier: MPL-2.0
import { preceding } from "./boundary-order-query.js";
import type {
  BoundaryRecordingRead,
  BoundaryRecordingWrite,
  StructuralBoundary,
} from "./boundary-recording.js";
import type { BlockId } from "../types/text.js";
import type { StableGap } from "../types/selection.js";
export interface BoundaryInsertionContext {
  cuts(block: BlockId): readonly string[];
  preceding(
    divider: Pick<StructuralBoundary, "ordinal"> | undefined,
  ): ReadonlySet<number>;
}
export function insertRecordedBoundaries(
  state: Pick<BoundaryRecordingRead, "boundaries" | "cutLinks" | "erasures">,
  block: BlockId,
  at: number,
  length: number,
  gap: StableGap | null | undefined,
  restoration: boolean,
  context: BoundaryInsertionContext | null,
  write: BoundaryRecordingWrite<"boundaries">,
): void {
  const earlier =
    restoration && gap?.codec === 3
      ? context
        ? context.preceding(state.boundaries[gap.boundary])
        : preceding(state, state.boundaries[gap.boundary])
      : new Set<number>();
  for (const id of context
    ? context.cuts(block)
    : Object.keys(state.boundaries)) {
    const cut = state.boundaries[id];
    if (!cut) throw Error("Boundary insertion marker is unavailable");
    if (
      cut.block === block &&
      cut.offset >= at &&
      // A paragraph start moves with typing before it, but keeps typing exactly
      // at its start on the right. Retained side relationships survive restoration.
      (cut.edge !== "start" || cut.offset > at) &&
      !(cut.offset === at && earlier.has(cut.ordinal)) &&
      !(cut.offset === at && gap?.listAffinity?.[id] === "right")
    )
      write("boundaries")[id] = { ...cut, offset: cut.offset + length };
  }
}
