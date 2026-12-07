// SPDX-License-Identifier: MPL-2.0
// Conversion owns authored marker slots. Cuts inside its code remain valid
// identities, but do not consume additional visible list numbers.
import { listMarkers, retainedMarker } from "./list-marker.js";
import { runStart } from "./list-numbering.js";
import { record } from "./list-presentation-state.js";
import type { ListPresentationState } from "./list-presentation-state.js";
import type { SourceBoundaryFamily } from "./source-edge-query.js";
import type { SourceWindow } from "../types/retained.js";
import type { BlockId } from "../types/text.js";
import type { ListKind, PresentedMarker } from "../types/list-presentation.js";
import type { NonEmpty } from "../types/content.js";

export interface ConversionMarkerSlot {
  readonly item: BlockId;
  readonly block: BlockId;
  readonly extent: SourceWindow;
  readonly type: ListKind;
  readonly start: number | null;
}
export interface ConversionNumberingState extends ListPresentationState {
  readonly listFamilies: Readonly<Record<string, SourceBoundaryFamily>>;
}
interface Partition {
  readonly family: SourceBoundaryFamily | undefined;
  readonly cuts: readonly string[];
  readonly blocks: readonly BlockId[];
}
interface Interval {
  readonly source: BlockId;
  readonly from: number;
  readonly to: number;
  readonly blocks: readonly BlockId[];
}
const isNodeId = (state: ListPresentationState, id: unknown): id is BlockId =>
  typeof id === "string" && !!state.nodes[id];
function cutBlock(family: SourceBoundaryFamily, id: string): BlockId {
  const cut = family.cuts[id];
  if (!cut) throw Error("Unknown numbering extent fence");
  return cut.block;
}
// Shared by admission and retained-item queries. No cache survives its caller.
function partitionReader(
  state: Pick<ConversionNumberingState, "listFamilies">,
) {
  const partitions = new Map<BlockId, Partition>();
  let families: readonly SourceBoundaryFamily[] | undefined;
  return (source: BlockId): Partition => {
    const cached = partitions.get(source);
    if (cached) return cached;
    families ??= Object.values(state.listFamilies);
    const family = families.find(
      (f) => f.kind !== "flow" && f.source === source,
    );
    const cuts = family?.order.filter((id) => id !== "home") || [];
    const value = {
      family,
      cuts,
      blocks: [
        source,
        ...cuts.map((id) => {
          if (!family) throw Error("Unknown numbering extent fence");
          return cutBlock(family, id);
        }),
      ],
    };
    partitions.set(source, value);
    return value;
  };
}
export function captureConversionNumbering<S extends ListPresentationState>(
  state: S,
  scope: BlockId,
  items: readonly BlockId[],
  extentFor: (state: S, block: BlockId) => SourceWindow,
): readonly ConversionMarkerSlot[] {
  const markers = new Map(
    listMarkers(state, scope).map((marker) => [marker.id, marker]),
  );
  return items.map((item) => {
    const block = state.nodes[item]?.children?.[0],
      marker = markers.get(item);
    if (!block || !marker) throw Error("Missing conversion marker item");
    return {
      item,
      block,
      extent: extentFor(state, block),
      type: marker.type,
      start: runStart(state.nodes[block]) ?? null,
    };
  });
}
function assertFence(
  value: unknown,
  cuts: readonly string[],
): asserts value is string | null {
  if (value !== null && (typeof value !== "string" || !cuts.includes(value)))
    throw Error("Unknown numbering extent fence");
}
export function validateConversionNumbering(
  state: ConversionNumberingState,
  scope: BlockId,
  basis: unknown,
  windows: readonly SourceWindow[],
  { review = false }: { readonly review?: boolean } = {},
): asserts basis is NonEmpty<ConversionMarkerSlot> {
  if (!Array.isArray(basis) || !basis.length)
    throw Error("Missing conversion numbering basis");
  const seen = new Set<BlockId>(),
    intervals: Interval[] = [];
  const partition = partitionReader(state);
  function span(input: unknown): Interval {
    const extent = record(input);
    if (
      Object.keys(extent).sort().join(",") !== "left,right,source" ||
      !isNodeId(state, extent.source)
    )
      throw Error("Invalid numbering source extent");
    const { cuts, blocks } = partition(extent.source);
    const left = extent.left,
      right = extent.right;
    assertFence(left, cuts);
    assertFence(right, cuts);
    const from = left === null ? 0 : cuts.indexOf(left) + 1,
      to = right === null ? Infinity : cuts.indexOf(right) + 1;
    if (from >= to) throw Error("Invalid numbering extent order");
    return { source: extent.source, from, to, blocks };
  }
  const selected = windows.map(span),
    slots: readonly unknown[] = basis;
  for (const input of slots) {
    const slot = record(input);
    if (
      Object.keys(slot).sort().join(",") !== "block,extent,item,start,type" ||
      !isNodeId(state, slot.block) ||
      !isNodeId(state, slot.item) ||
      seen.has(slot.block) ||
      state.nodes[slot.block]?.type !== "paragraph" ||
      state.nodes[slot.item]?.type !== "list_item" ||
      (slot.type !== "ordered_list" && slot.type !== "bullet_list") ||
      (slot.start !== null &&
        (typeof slot.start !== "number" ||
          !Number.isSafeInteger(slot.start) ||
          slot.start < 1))
    )
      throw Error("Invalid conversion marker slot");
    seen.add(slot.block);
    const own = span(slot.extent),
      index = own.blocks.indexOf(slot.block);
    if (
      index < own.from ||
      index >= own.to ||
      !selected.some(
        (s) => s.source === own.source && s.from <= own.from && s.to >= own.to,
      ) ||
      intervals.some(
        (s) => s.source === own.source && s.from < own.to && own.from < s.to,
      )
    )
      throw Error("Numbering slot is outside selected source");
    intervals.push(own);
    if (review) {
      const list = state.nodes[scope];
      if (
        !list ||
        (list.type !== "ordered_list" && list.type !== "bullet_list") ||
        retainedMarker(state, slot.item, slot.block, list.type) !== slot.type ||
        (runStart(state.nodes[slot.block]) ?? null) !== slot.start
      )
        throw Error("List numbering changed; review conversion again");
    }
  }
}
export interface ConversionMarkerGroup {
  readonly id: string;
  readonly members: ReadonlySet<BlockId>;
  readonly numbering: readonly Pick<ConversionMarkerSlot, "type" | "start">[];
}
export function projectedListMarkers(
  state: ListPresentationState,
  scope: BlockId,
  entries: readonly {
    readonly id: BlockId;
    readonly leaves: readonly BlockId[];
  }[],
  groups: readonly ConversionMarkerGroup[],
): ReadonlyMap<BlockId, PresentedMarker> {
  const original = new Map(
    listMarkers(state, scope).map((marker) => [marker.id, marker]),
  );
  const result = new Map<BlockId, PresentedMarker>(),
    used = new Set<string>();
  let next = state.nodes[scope]?.order ?? 1,
    previous = new Set<string>();
  for (const entry of entries) {
    const owners = groups.filter((group) =>
      entry.leaves.some((id) => group.members.has(id)),
    );
    if (owners.length) {
      for (const group of owners) {
        if (used.has(group.id) && !previous.has(group.id))
          throw Error("Conversion numbering scope is no longer contiguous");
        if (!used.has(group.id)) {
          for (const slot of group.numbering)
            if (slot.type === "ordered_list") {
              next = slot.start ?? next;
              next++;
            }
          used.add(group.id);
        }
      }
      previous = new Set(owners.map((group) => group.id));
      continue;
    }
    previous = new Set();
    const marker = original.get(entry.id),
      paragraphId = state.nodes[entry.id]?.children?.[0];
    if (!marker) throw Error("Missing conversion marker item");
    if (marker.type === "ordered_list") {
      next =
        runStart(paragraphId ? state.nodes[paragraphId] : undefined) ?? next;
      result.set(entry.id, { id: entry.id, type: marker.type, number: next++ });
    } else result.set(entry.id, { id: entry.id, type: marker.type });
  }
  return result;
}
// Only retained items consume captured slots. Other items may have returned to
// the list after the original conversion was undone.
export function retainedNumbering<
  R extends Pick<ConversionMarkerSlot, "extent">,
>(
  state: Pick<ConversionNumberingState, "listFamilies">,
  basis: readonly R[],
  members: ReadonlySet<BlockId>,
  owner: ReadonlyMap<BlockId, BlockId>,
): readonly R[] {
  const partition = partitionReader(state);
  return basis.filter((slot) => {
    const extent = slot.extent,
      { family, cuts, blocks } = partition(extent.source);
    const from = extent.left === null ? 0 : cuts.indexOf(extent.left) + 1;
    const to =
      extent.right === null ? blocks.length : cuts.indexOf(extent.right) + 1;
    return blocks.slice(from, to).some((id) => {
      let visible = id;
      if (family && !owner.has(id)) {
        const index = blocks.indexOf(id);
        const previous = cuts
          .slice(0, index)
          .findLast((c) => family.cuts[c]?.active);
        visible = previous ? cutBlock(family, previous) : family.source;
      }
      const projected = owner.get(visible);
      return projected !== undefined && members.has(projected);
    });
  });
}
