// SPDX-License-Identifier: MPL-2.0
import { slicePieces } from "../text/pieces.js";
import { mapNonEmpty } from "../collections/non-empty.js";
import type { NonEmpty } from "../types/content.js";
import type { BlockId, Piece } from "../types/text.js";
import type { RetainedBoundaryCut } from "./boundary-retention-state.js";
import type { SourceBoundaryFamily } from "./source-edge-query.js";
export interface BoundaryPartitionFamily extends Pick<
  SourceBoundaryFamily,
  "source" | "order"
> {
  readonly cuts: Readonly<
    Record<
      string,
      Pick<RetainedBoundaryCut, "id" | "block" | "active"> & {
        readonly marker: string;
      }
    >
  >;
}
export interface BoundaryRepartitionPlan {
  readonly blocks: NonEmpty<BlockId>;
  readonly segments: NonEmpty<{
    readonly block: BlockId;
    readonly pieces: readonly Piece[];
  }>;
  readonly markers: readonly {
    readonly marker: string;
    readonly right: BlockId;
  }[];
  readonly activeBlocks: ReadonlyMap<string, BlockId>;
}
// Compute the text ranges together for the next repartition.
// Marker updates use the same cut/block association as the text partition.
export function planBoundaryRepartition(
  family: BoundaryPartitionFamily,
  pieces: readonly Piece[],
  total: number,
  absolute: (marker: string) => number,
  fail: (message: string) => Error,
  orderError = "Flow cut order changed",
): BoundaryRepartitionPlan {
  const active: { id: string; block: BlockId; marker: string }[] = [];
  for (const id of family.order) {
    if (id === "home") continue;
    const cut = family.cuts[id];
    if (!cut) throw fail("Flow cut is unavailable");
    if (cut.active) active.push({ id, block: cut.block, marker: cut.marker });
  }
  const blocks: NonEmpty<BlockId> = [
    family.source,
    ...active.map((c) => c.block),
  ];
  const offsets = active.map((c) => absolute(c.marker));
  let previous = 0;
  for (const offset of offsets) {
    if (offset < 0 || offset > total || offset < previous)
      throw fail(orderError);
    previous = offset;
  }
  let from = 0;
  const segments = mapNonEmpty(blocks, (block, i) => {
    const to = offsets[i] ?? total;
    const segment = { block, pieces: slicePieces(pieces, from, to) };
    from = to;
    return segment;
  });
  return {
    blocks,
    segments,
    markers: active.map((c) => ({ marker: c.marker, right: c.block })),
    activeBlocks: new Map(active.map((c) => [c.id, c.block])),
  };
}
