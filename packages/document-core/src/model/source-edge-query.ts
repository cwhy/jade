// SPDX-License-Identifier: MPL-2.0
import type { RetainedTextReadState, SourceWindow } from "../types/retained.js";
import type { BlockId } from "../types/text.js";
import type { RetainedBoundaryFamily } from "./boundary-retention-state.js";
export interface SourceEdge {
  readonly source: BlockId;
  readonly cut: string | null;
}
export type SourceSide = "before" | "after";
export interface SourceBoundary {
  readonly side: SourceSide;
  readonly anchor: BlockId;
  readonly sourceEdge?: SourceEdge;
}
export interface SourceBoundaryFamily extends RetainedBoundaryFamily {
  readonly source: BlockId;
  readonly order: readonly string[];
}
export interface SourceBoundaryState extends Pick<
  RetainedTextReadState,
  "nodes"
> {
  readonly listFamilies: Readonly<Record<string, SourceBoundaryFamily>>;
}
function fail(message: string): never {
  throw Error("Source boundary: " + message);
}
export interface SourceFamilyRead<
  F extends SourceBoundaryFamily = SourceBoundaryFamily,
> {
  readonly listFamilies: Readonly<Record<string, F>>;
}
export interface DisplayedSourceFamily extends SourceBoundaryFamily {
  readonly layout: { readonly blocks: readonly BlockId[] };
}
export type ConversionBoundaryId = `cut:${string}` | `seed:${BlockId}`;
// Source lookup also serves untrusted fence validation, before identity admission.
export function sourceBoundaryFamily<F extends SourceBoundaryFamily>(
  state: SourceFamilyRead<F>,
  source: string,
): F | undefined {
  return Object.values(state.listFamilies).find(
    (f) => f.kind !== "flow" && f.source === source,
  );
}
// Display membership and retained cut membership are intentionally different:
// inactive cuts may be retained without currently displaying their block.
export function displayedSourceFamily<F extends DisplayedSourceFamily>(
  state: SourceFamilyRead<F>,
  block: BlockId,
): F | undefined {
  return Object.values(state.listFamilies).find(
    (f) => f.kind !== "flow" && f.layout.blocks.includes(block),
  );
}
export function sourceWindowFor(
  state: SourceFamilyRead<DisplayedSourceFamily>,
  block: BlockId,
): SourceWindow {
  const family = displayedSourceFamily(state, block);
  if (!family) return { source: block, left: null, right: null };
  const cuts = cutsOf(family),
    index = family.layout.blocks.indexOf(block);
  return {
    source: family.source,
    left: cuts[index - 1] ?? null,
    right: cuts[index] ?? null,
  };
}
export function sourceBoundaryBefore(
  state: SourceFamilyRead<DisplayedSourceFamily>,
  block: BlockId,
): ConversionBoundaryId {
  const family = displayedSourceFamily(state, block);
  const cut =
    family &&
    Object.values(family.cuts).find((c) => c.block === block && c.active);
  return cut ? `cut:${cut.id}` : `seed:${block}`;
}
const containing = (state: SourceBoundaryState, block: BlockId) =>
  Object.values(state.listFamilies).find(
    (f) =>
      f.kind !== "flow" &&
      (f.source === block ||
        Object.values(f.cuts).some((c) => c.block === block)),
  );
function cutAt(family: SourceBoundaryFamily, id: string) {
  const cut = family.cuts[id];
  if (!cut) fail("unknown retained cut");
  return cut;
}
const cutsOf = (family: SourceBoundaryFamily) =>
  family.order.filter((id) => id !== "home" && cutAt(family, id).active);
// Exterior positions retain a source fence; new cuts inside it cannot move them.
export function captureSourceEdge(
  state: SourceBoundaryState,
  block: BlockId,
  side: SourceSide,
): SourceEdge {
  const family = containing(state, block);
  if (!family) return { source: block, cut: null };
  const cuts = cutsOf(family),
    blocks = [family.source, ...cuts.map((id) => cutAt(family, id).block)],
    index = blocks.indexOf(block);
  if (index < 0) fail("selected text partition is unavailable");
  return {
    source: family.source,
    cut: (side === "after" ? cuts[index] : cuts[index - 1]) ?? null,
  };
}
// This is an untrusted retained-record boundary; types do not replace validation.
export function validateSourceEdge(
  state: SourceBoundaryState,
  input: unknown,
  block?: BlockId,
): SourceBoundaryFamily | undefined {
  if (!input || typeof input !== "object" || Array.isArray(input))
    fail("invalid retained fence");
  const edge = input;
  if (
    Object.keys(edge).some((k) => k !== "source" && k !== "cut") ||
    !("source" in edge) ||
    typeof edge.source !== "string" ||
    !("cut" in edge) ||
    !(edge.cut === null || typeof edge.cut === "string")
  )
    fail("invalid retained fence");
  if (!state.nodes[edge.source]?.text) fail("unknown text source");
  const family = sourceBoundaryFamily(state, edge.source);
  if (edge.cut !== null && (edge.cut === "home" || !family?.cuts[edge.cut]))
    fail("unknown retained cut");
  if (
    block !== undefined &&
    block !== edge.source &&
    !Object.values(family?.cuts || {}).some((c) => c.block === block)
  )
    fail("target belongs to another source");
  return family;
}
export function resolveSourceEdge(
  state: SourceBoundaryState,
  edge: SourceEdge,
  side: SourceSide,
): BlockId {
  const family = validateSourceEdge(state, edge);
  if (!family) return edge.source;
  const cuts = cutsOf(family),
    blocks: [BlockId, ...BlockId[]] = [
      family.source,
      ...cuts.map((id) => cutAt(family, id).block),
    ];
  if (edge.cut === null) return side === "after" ? blocks.at(-1)! : blocks[0];
  const index = cuts.indexOf(edge.cut);
  if (index < 0) fail("retained cut is inactive");
  // An active cut lies between blocks[index] and blocks[index+1].
  return blocks[index + (side === "before" ? 1 : 0)]!;
}
export function sameSourceBoundary(
  a: SourceBoundary,
  b: SourceBoundary,
): boolean {
  if (a.side !== b.side) return false;
  return a.sourceEdge && b.sourceEdge
    ? a.sourceEdge.source === b.sourceEdge.source &&
        a.sourceEdge.cut === b.sourceEdge.cut
    : a.anchor === b.anchor;
}

// Conversion and displayed-gap placement share source-window membership without
// importing the conversion projection/command graph.
export function sourceWindowMembers(
  state: SourceFamilyRead,
  extent: SourceWindow,
): readonly BlockId[] {
  const family = sourceBoundaryFamily(state, extent.source);
  const failWindow = (message: string): never => {
    throw Error("Text conversion proof: " + message);
  };
  if (!family) {
    if (extent.left !== null || extent.right !== null)
      failWindow("missing retained partition fence");
    return [extent.source];
  }
  for (const id of [extent.left, extent.right])
    if (id !== null && !family.cuts[id]?.active)
      failWindow("inactive selected partition fence");
  const cuts = cutsOf(family),
    blocks = [family.source, ...cuts.map((id) => cutAt(family, id).block)];
  const start = extent.left === null ? 0 : cuts.indexOf(extent.left) + 1;
  const end =
    extent.right === null ? blocks.length : cuts.indexOf(extent.right) + 1;
  if (start < 0 || end <= start) failWindow("invalid partition extent");
  return blocks.slice(start, end);
}

// Language/Undo ownership queries retain inactive cuts. Do not reuse the active
// fence admission path above: releasing a cut does not erase its source identity.
export function retainedWindowsContain(
  state: SourceFamilyRead,
  windows: readonly SourceWindow[],
  visible: { has(source: BlockId): boolean },
  block: BlockId,
): boolean {
  let families: Map<BlockId, SourceBoundaryFamily> | undefined;
  const partitions = new Map<
    SourceBoundaryFamily,
    {
      readonly cuts: ReadonlyMap<string, number>;
      readonly blocks: ReadonlyMap<BlockId, number>;
      readonly length: number;
    }
  >();
  for (const extent of windows) {
    if (!visible.has(extent.source)) continue;
    if (!families) {
      families = new Map();
      for (const family of Object.values(state.listFamilies))
        if (family.kind !== "flow" && !families.has(family.source))
          families.set(family.source, family);
    }
    const family = families.get(extent.source);
    if (!family) {
      if (block === extent.source) return true;
      continue;
    }
    let partition = partitions.get(family);
    if (!partition) {
      const cuts = family.order.filter((key) => key !== "home"),
        blocks = [
          family.source,
          ...cuts.map((key) => cutAt(family, key).block),
        ],
        cutIndex = new Map<string, number>(),
        blockIndex = new Map<BlockId, number>();
      cuts.forEach((id, index) => {
        if (!cutIndex.has(id)) cutIndex.set(id, index);
      });
      blocks.forEach((id, index) => {
        if (!blockIndex.has(id)) blockIndex.set(id, index);
      });
      partition = { cuts: cutIndex, blocks: blockIndex, length: blocks.length };
      partitions.set(family, partition);
    }
    const start =
        extent.left === null ? 0 : (partition.cuts.get(extent.left) ?? -1) + 1,
      end =
        extent.right === null
          ? partition.length
          : (partition.cuts.get(extent.right) ?? -1) + 1,
      index = partition.blocks.get(block) ?? -1;
    if (index >= start && index < end) return true;
  }
  return false;
}
