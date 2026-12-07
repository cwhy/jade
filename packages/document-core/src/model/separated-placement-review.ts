// SPDX-License-Identifier: MPL-2.0
import { readNeighbours } from "./neighbor-storage.js";
import type { NeighborChunkRead } from "./neighbor-storage.js";
// Admission of a retained cut's separated placement, not the complete cut,
// flow family, or document. Retired nodes remain valid placement witnesses.
export interface SeparatedPlacementRead extends NeighborChunkRead {
  readonly nodes: Readonly<
    Record<string, { readonly type: string } | undefined>
  >;
}
const array: (value: unknown) => value is readonly unknown[] = Array.isArray;
function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !array(value);
}
export function reviewSeparatedPlacement(
  state: SeparatedPlacementRead,
  input: unknown,
): void {
  const invalid = () => Error("Invalid separated paragraph placement");
  if (!record(input)) throw invalid();
  const p = input.separatedPlacement;
  if (!p) return;
  if (!record(p)) throw invalid();
  if (p.neighbours !== undefined) {
    const n = readNeighbours(state, p.neighbours),
      seen = new Set<string>();
    for (const sequence of [n.preceding, n.following])
      for (const id of sequence) {
        if (
          typeof id !== "string" ||
          !Object.hasOwn(state.nodes, id) ||
          seen.has(id)
        )
          throw Error("Invalid separated paragraph neighbours");
        seen.add(id);
      }
  }
  const node = (id: unknown) =>
    typeof id === "string" ? state.nodes[id] : undefined;
  const parent = node(p.parent);
  if (p.wrapper) {
    const wrapper = p.wrapper;
    if (
      !record(wrapper) ||
      (parent?.type !== "ordered_list" && parent?.type !== "bullet_list") ||
      wrapper.id !== input.wrapper ||
      node(wrapper.id)?.type !== "list_item" ||
      wrapper.type !== "list_item" ||
      wrapper.live !== true ||
      !array(wrapper.children) ||
      wrapper.children.length !== 1 ||
      wrapper.children[0] !== (p.side === "left" ? p.left : input.block) ||
      (p.side !== undefined &&
        !(
          p.side === "left" &&
          typeof p.left === "string" &&
          node(p.left) &&
          node(p.home)?.type === "list_item"
        )) ||
      typeof p.retirement !== "string"
    )
      throw invalid();
  } else if (parent?.type !== "doc" && parent?.type !== "cell") throw invalid();
  if (
    ![p.after, p.before].every(
      (id) => id === null || (typeof id === "string" && !!node(id)),
    )
  )
    throw invalid();
}
