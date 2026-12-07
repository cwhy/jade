// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
import type { DocumentTopology } from "../types/document.js";
import type { TextPoint } from "../types/selection.js";
import type { BoundaryPartitionFamily } from "./boundary-repartition-plan.js";
interface AffinityFamily extends Pick<
  BoundaryPartitionFamily,
  "order" | "cuts"
> {
  readonly layout: { readonly blocks: readonly BlockId[] };
}
export interface ListAffinityRead extends DocumentTopology {
  readonly listFamilies: Readonly<Record<string, AffinityFamily>>;
  readonly replicas: Readonly<Record<string, { readonly length: number }>>;
  readonly boundaries: Readonly<Record<string, TextPoint>>;
}
type Cut = AffinityFamily["cuts"][string];
interface AffinityView {
  readonly bases: ReadonlyMap<BlockId, number>;
  readonly parts: ReadonlyMap<BlockId, number>;
  readonly active: ReadonlyMap<string, number>;
  readonly coincident: ReadonlyMap<number, readonly Cut[]>;
}
export interface ListAffinityResult {
  readonly listAffinity?: Readonly<Record<string, "left" | "right">>;
}
// Capture the authored side of coincident retained cuts. This invocation-local
// reader must be discarded before text/topology writes; it retains no history.
export function listGapAffinityReader(
  state: ListAffinityRead,
): (block: BlockId, offset: number) => ListAffinityResult {
  const byBlock = new Map<BlockId, AffinityFamily>();
  const views = new Map<AffinityFamily, AffinityView>();
  const length = (block: BlockId): number => {
    const node = state.nodes[block];
    const replica =
      node?.text === undefined ? undefined : state.replicas[node.text];
    if (!replica) throw Error("List affinity text replica is unavailable");
    return replica.length;
  };
  for (const family of Object.values(state.listFamilies))
    for (const block of family.layout.blocks)
      if (!byBlock.has(block)) byBlock.set(block, family);
  return (block, offset) => {
    const family = byBlock.get(block);
    if (!family) return {};
    let view = views.get(family);
    if (!view) {
      const bases = new Map<BlockId, number>(),
        parts = new Map<BlockId, number>();
      const coincident = new Map<number, Cut[]>();
      let total = 0;
      family.layout.blocks.forEach((id, i) => {
        bases.set(id, total);
        parts.set(id, i);
        total += length(id);
      });
      const active = new Map<string, number>();
      for (const id of family.order) {
        if (id === "home") continue;
        const cut = family.cuts[id];
        if (!cut) throw Error("List affinity cut is unavailable");
        if (cut.active) active.set(id, active.size);
      }
      for (const cut of Object.values(family.cuts)) {
        const marker = state.boundaries[cut.marker];
        const base = marker === undefined ? undefined : bases.get(marker.block);
        if (!marker || base === undefined)
          throw Error("List affinity marker left its partition");
        const position = base + marker.offset;
        const cuts = coincident.get(position);
        if (cuts) cuts.push(cut);
        else coincident.set(position, [cut]);
      }
      view = { bases, parts, active, coincident };
      views.set(family, view);
    }
    const base = view.bases.get(block),
      part = view.parts.get(block);
    if (base === undefined || part === undefined)
      throw Error("List affinity block left its partition");
    const listAffinity: Record<string, "left" | "right"> = {};
    for (const cut of view.coincident.get(base + offset) ?? [])
      listAffinity[cut.marker] = cut.active
        ? part <= (view.active.get(cut.id) ?? -1)
          ? "left"
          : "right"
        : offset === length(block) && offset > 0
          ? "left"
          : "right";
    return Object.keys(listAffinity).length ? { listAffinity } : {};
  };
}
export function listGapAffinities(
  state: ListAffinityRead,
  block: BlockId,
  offset: number,
): ListAffinityResult {
  return listGapAffinityReader(state)(block, offset);
}
