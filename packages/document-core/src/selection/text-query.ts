// SPDX-License-Identifier: MPL-2.0
// Checked queries over the lazy document view. Legacy state-to-view wiring stays
// in range.js until its model dependencies are migrated.
import type { DocumentReadView } from "../types/document.js";
import type {
  TextPoint,
  TextSelection,
  RangeSlice,
} from "../types/selection.js";
export class ReviewRequired extends Error {}
const clone = <T>(value: T): T => structuredClone(value);
function point(view: DocumentReadView, p: TextPoint) {
  const n = view.node(p.block),
    replica = n?.live && n.text && { length: view.length(p.block) };
  if (
    !replica ||
    !Number.isInteger(p.offset) ||
    p.offset < 0 ||
    p.offset > replica.length
  )
    throw new ReviewRequired("Invalid selection endpoint");
  return {
    gap: view.gapAt(p.block, p.offset),
    block: p.block,
    offset: p.offset,
  };
}
export function captureRange(
  structure: DocumentReadView,
  epoch: number,
  anchor: TextPoint,
  focus: TextPoint,
): TextSelection {
  const order = structure.order,
    a = point(structure, anchor),
    f = point(structure, focus),
    ai = structure.position(a.block),
    fi = structure.position(f.block);
  if (ai === undefined || fi === undefined)
    throw new ReviewRequired("Selection target is not reachable");
  const field = structure.isField(a.block) || structure.isField(f.block);
  if (field && a.block !== f.block)
    throw new ReviewRequired("Document fields are separate selections");
  const backwards = ai > fi || (ai === fi && a.offset > f.offset),
    start = backwards ? f : a,
    end = backwards ? a : f;
  const blocks = field
    ? [a.block]
    : order.slice(
        structure.position(start.block),
        structure.position(end.block)! + 1,
      );
  const slices = blocks.map((block, i): RangeSlice => {
    const n = structure.node(block),
      from = i === 0 ? start.offset : 0,
      to = i === blocks.length - 1 ? end.offset : structure.length(block);
    if (!n?.text) throw new ReviewRequired("Invalid selection endpoint");
    return {
      block,
      type: n.type,
      parent: structure.parent(block)?.id,
      from,
      to,
      atoms: from === to ? [] : clone(structure.text(block).slice(from, to)),
    };
  });
  // Object/container boundaries are explicit. Text deletion never removes grid/list/image objects.
  return {
    version: 1,
    ...(blocks.some((id) => structure.changed(id)) ? { logical: true } : {}),
    epoch,
    anchor: a.gap,
    focus: f.gap,
    backwards,
    start: start.gap,
    end: end.gap,
    slices: slices as [RangeSlice, ...RangeSlice[]],
    collapsed: a.block === f.block && a.offset === f.offset,
  };
}
export function resolveRange(
  view: DocumentReadView,
  epoch: number,
  range: TextSelection,
) {
  if (range.epoch !== epoch)
    throw new ReviewRequired("Document changed; select a new destination");
  return {
    anchor: view.resolveGap(range.anchor),
    focus: view.resolveGap(range.focus),
  };
}
export function validateDestination(
  view: DocumentReadView,
  epoch: number,
  range: TextSelection,
) {
  const p = resolveRange(view, epoch, range),
    now = captureRange(view, epoch, p.anchor, p.focus);
  const signature = (r: TextSelection) =>
    r.slices.map((s) => [
      s.block,
      s.parent,
      s.type,
      s.atoms.map((a) => [a.id, a.char, a.marks]),
    ]);
  if (JSON.stringify(signature(now)) !== JSON.stringify(signature(range)))
    throw new ReviewRequired("Destination changed; review the paste again");
  return now;
}
export function fragmentOf(range: TextSelection) {
  return {
    version: 1 as const,
    blocks: range.slices.map((s) => ({
      type: s.type,
      content: s.atoms.map((a) => ({ text: a.char, marks: clone(a.marks) })),
    })),
  };
}
