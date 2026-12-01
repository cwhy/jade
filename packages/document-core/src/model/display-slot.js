// SPDX-License-Identifier: MPL-2.0
// Independent births remember the displayed gap they observed. Neighbor move
// tokens keep that gap stationary when a section is moved again or undone.
import {
  captureSourceEdge,
  resolveSourceEdge,
  validateSourceEdge,
  holdSourceEdge,
} from "./source-edge.js";
import { members } from "./text-conversion.js";
const fail = (m) => {
  throw Error("Display boundary: " + m);
};
const moves = (s) => s.nodes[s.root].sectionMoves || [];
function token(state, id, through = null) {
  const all = moves(state),
    known = through
      ? all.slice(0, all.findIndex((e) => e.id === through) + 1)
      : all;
  return (
    known.findLast(
      (e) =>
        e.active &&
        (e.section.nodes.includes(id) ||
          e.section.windows.some((w) => members(state, w).includes(id))),
    )?.id ?? null
  );
}
function leaf(view, id, side) {
  const node = view.node(id);
  if (!node) return null;
  if (node.text) {
    const blocks = view.group(id).blocks;
    return side === "after" ? blocks.at(-1) : blocks[0];
  }
  if (node.type === "image") return id;
  const children = node.children || [];
  return children.length
    ? leaf(view, side === "after" ? children.at(-1) : children[0], side)
    : null;
}
function reference(state, view, id, side) {
  const source = leaf(view, id, side);
  if (!source) return null;
  return {
    node: source,
    edge: state.nodes[source].text
      ? captureSourceEdge(state, source, side)
      : null,
    move: token(state, source),
    placement: state.nodes[source].placement ?? null,
  };
}
export function captureDisplaySlot(state, view, block, side) {
  const parent = view.parent(block);
  if (!moves(state).some((e) => e.active && e.parent === parent.id))
    return null;
  const i = parent.children.indexOf(block) + (side === "after" ? 1 : 0);
  return {
    after: moves(state).findLast((e) => e.parent === parent.id).id,
    preferred: side === "after" ? "previous" : "next",
    previous: reference(state, view, parent.children[i - 1], "after"),
    next: reference(state, view, parent.children[i], "before"),
  };
}
export function validateDisplaySlot(state, slot, parent) {
  if (
    !slot ||
    Object.keys(slot).sort().join(",") !== "after,next,preferred,previous" ||
    !["previous", "next"].includes(slot.preferred) ||
    !slot[slot.preferred]
  )
    fail("invalid observed gap");
  if (!moves(state).some((e) => e.id === slot.after && e.parent === parent))
    fail("unknown observed placement frontier");
  for (const ref of [slot.previous, slot.next])
    if (ref !== null) {
      if (
        !ref ||
        Object.keys(ref).sort().join(",") !== "edge,move,node,placement" ||
        typeof ref.node !== "string" ||
        !state.nodes[ref.node] ||
        !(ref.move === null || typeof ref.move === "string") ||
        !(ref.placement === null || typeof ref.placement === "string")
      )
        fail("invalid observed neighbor");
      if (ref.edge) validateSourceEdge(state, ref.edge, ref.node);
      else if (state.nodes[ref.node].type !== "image")
        fail("invalid nontext neighbor");
      if (
        ref.move !== null &&
        (!moves(state).some((e) => e.id === ref.move && e.parent === parent) ||
          moves(state).findIndex((e) => e.id === ref.move) >
            moves(state).findIndex((e) => e.id === slot.after))
      )
        fail("unknown observed movement");
    }
}
export function resolveDisplaySlot(state, slot, through = null) {
  const resolve = (key) => {
    const ref = slot[key],
      side = key === "previous" ? "after" : "before";
    if (!ref) return null;
    const target = ref.edge
      ? resolveSourceEdge(state, ref.edge, side)
      : ref.node;
    if (
      !state.nodes[target]?.live ||
      (state.nodes[ref.node].placement ?? null) !== ref.placement ||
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
export function holdDisplaySlot(state, slot, action, host) {
  if (!slot) return null;
  const holds = {};
  for (const key of ["previous", "next"])
    if (slot[key]?.edge) {
      const hold = holdSourceEdge(
        state,
        slot[key].edge,
        `${action}:display-${key}`,
        host,
      );
      if (hold) holds[key] = hold;
    }
  return Object.keys(holds).length ? holds : null;
}
export function syncDisplayHolds(state, record, active, host) {
  if (!record.displayHolds) return;
  const holds = { ...record.displayHolds };
  let changed = false;
  for (const [key, hold] of Object.entries(holds))
    if (hold.active !== active) {
      holds[key] = {
        active,
        inverse: host.execute(
          hold.inverse,
          `${host.action}:display-${key}:${record.id}`,
        ),
      };
      changed = true;
    }
  if (changed)
    host.write("creations")[record.id] = {
      ...state.creations[record.id],
      displayHolds: holds,
    };
}
export function validateDisplayHolds(state, record, validateHold) {
  const slot = record.boundary?.containerEdge?.display;
  if (!slot) {
    if (record.displayHolds) fail("holds without observed gap");
    return;
  }
  if (
    Object.keys(record.displayHolds || {}).some(
      (k) => !["previous", "next"].includes(k),
    )
  )
    fail("unknown observed fence");
  for (const key of ["previous", "next"]) {
    const ref = slot[key];
    validateHold(state, {
      id: `${record.id}:display-${key}`,
      boundary: ref?.edge ? { sourceEdge: ref.edge, anchor: ref.node } : {},
      boundaryHold: record.displayHolds?.[key],
    });
  }
}
// Base list projection handles a gap inside a restored item. When the anchor is
// still displayed outside, reapply this independent gap after section ordering.
export function projectDisplaySlots(state, children, placements, through) {
  let result = [...children];
  // Replay births in acceptance order: later after-insertions sit nearer the
  // anchor, while before-insertions retain their earlier sibling order.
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
