// SPDX-License-Identifier: MPL-2.0
import {
  captureSourceEdge,
  resolveSourceEdge,
  validateSourceEdge,
  sourceWindowMembers,
} from "./source-edge-query.js";
import type { SourceSide } from "./source-edge-query.js";
import type { BlockId } from "../types/text.js";
import type {
  DisplayPlacementState,
  DisplayPlacementView,
  DisplayReference,
  DisplaySlot,
  DisplayPosition,
  ObservedPlacement,
} from "./display-placement-state.js";
function fail(message: string): never {
  throw Error("Display boundary: " + message);
}
function moves(state: DisplayPlacementState) {
  const root = state.nodes[state.root];
  if (!root) fail("missing document root");
  return root.sectionMoves || [];
}
function token(
  state: DisplayPlacementState,
  id: BlockId,
  through: string | null = null,
): string | null {
  const all = moves(state),
    known = through
      ? all.slice(0, all.findIndex((e) => e.id === through) + 1)
      : all;
  return (
    known.findLast(
      (e) =>
        e.active &&
        (e.section.nodes.includes(id) ||
          e.section.windows.some((w) =>
            sourceWindowMembers(state, w).includes(id),
          )),
    )?.id ?? null
  );
}
function leaf(
  view: DisplayPlacementView,
  id: BlockId | undefined,
  side: SourceSide,
): BlockId | null {
  if (id === undefined) return null;
  const node = view.node(id);
  if (!node) return null;
  if (node.text) {
    const blocks = view.group(id).blocks;
    return (side === "after" ? blocks.at(-1) : blocks[0]) ?? null;
  }
  if (node.type === "image") return id;
  const children = node.children || [];
  return children.length
    ? leaf(view, side === "after" ? children.at(-1) : children[0], side)
    : null;
}
function reference(
  state: DisplayPlacementState,
  view: DisplayPlacementView,
  id: BlockId | undefined,
  side: SourceSide,
): DisplayReference | null {
  const source = leaf(view, id, side);
  if (!source) return null;
  const node = state.nodes[source];
  if (!node) fail("missing retained neighbor");
  return {
    node: source,
    edge: node.text ? captureSourceEdge(state, source, side) : null,
    move: token(state, source),
    placement: node.placement ?? null,
  };
}
export function captureDisplaySlot(
  state: DisplayPlacementState,
  view: DisplayPlacementView,
  block: BlockId,
  side: SourceSide,
): DisplaySlot | null {
  const parent = view.parent(block);
  if (!parent) fail("missing displayed parent");
  const all = moves(state);
  if (!all.some((e) => e.active && e.parent === parent.id)) return null;
  const last = all.findLast((e) => e.parent === parent.id)!;
  const i = parent.children.indexOf(block) + (side === "after" ? 1 : 0);
  const previous = reference(state, view, parent.children[i - 1], "after"),
    next = reference(state, view, parent.children[i], "before");
  if (side === "after") {
    if (!previous) fail("invalid observed gap");
    return { after: last.id, preferred: "previous", previous, next };
  }
  if (!next) fail("invalid observed gap");
  return { after: last.id, preferred: "next", previous, next };
}
function record(input: unknown): Record<string, unknown> | null {
  return input !== null && typeof input === "object" && !Array.isArray(input)
    ? (input as Record<string, unknown>)
    : null;
}
export function validateDisplaySlot(
  state: DisplayPlacementState,
  input: unknown,
  parent: BlockId,
): asserts input is DisplaySlot {
  const slot = record(input);
  if (
    !slot ||
    Object.keys(slot).sort().join(",") !== "after,next,preferred,previous" ||
    !(slot.preferred === "previous" || slot.preferred === "next") ||
    !slot[slot.preferred]
  )
    fail("invalid observed gap");
  const all = moves(state);
  if (!all.some((e) => e.id === slot.after && e.parent === parent))
    fail("unknown observed placement frontier");
  for (const value of [slot.previous, slot.next]) {
    if (value === null) continue;
    const ref = record(value);
    if (
      !ref ||
      Object.keys(ref).sort().join(",") !== "edge,move,node,placement" ||
      typeof ref.node !== "string" ||
      !state.nodes[ref.node] ||
      !(ref.move === null || typeof ref.move === "string") ||
      !(ref.placement === null || typeof ref.placement === "string")
    )
      fail("invalid observed neighbor");
    if (ref.edge !== null)
      validateSourceEdge(state, ref.edge, ref.node as BlockId);
    else if (state.nodes[ref.node]?.type !== "image")
      fail("invalid nontext neighbor");
    if (
      ref.move !== null &&
      (!all.some((e) => e.id === ref.move && e.parent === parent) ||
        all.findIndex((e) => e.id === ref.move) >
          all.findIndex((e) => e.id === slot.after))
    )
      fail("unknown observed movement");
  }
}
export function resolveDisplaySlot(
  state: DisplayPlacementState,
  slot: DisplaySlot,
  through: string | null = null,
): DisplayPosition {
  const resolve = (key: "previous" | "next"): DisplayPosition | null => {
    const ref = slot[key],
      side = key === "previous" ? "after" : "before";
    if (!ref) return null;
    const target = ref.edge
      ? resolveSourceEdge(state, ref.edge, side)
      : ref.node;
    if (!state.nodes[target]?.live) return null;
    const retained = state.nodes[ref.node];
    if (!retained) fail("missing retained neighbor");
    if (
      (retained.placement ?? null) !== ref.placement ||
      token(state, target, through) !== ref.move
    )
      return null;
    return { target, side };
  };
  return (
    resolve(slot.preferred) ||
    resolve(slot.preferred === "previous" ? "next" : "previous") || {
      gap: slot.previous ? "end" : "start",
    }
  );
}
export function projectDisplaySlots(
  state: DisplayPlacementState,
  children: readonly BlockId[],
  placements: readonly ObservedPlacement[],
  through: string | undefined,
): readonly BlockId[] {
  let result = [...children];
  for (const p of [...placements].sort((a, b) => a.rank - b.rank)) {
    if (!p.observed || p.observed.after !== through || p.outer) continue;
    const display = resolveDisplaySlot(state, p.observed, through);
    if (display.gap || !result.includes(display.target)) continue;
    const chosen = result.filter((id) => p.roots.includes(id));
    if (!chosen.length) continue;
    result = result.filter((id) => !p.roots.includes(id));
    const at =
      result.indexOf(display.target) + (display.side === "after" ? 1 : 0);
    result.splice(at, 0, ...chosen);
  }
  return result;
}
