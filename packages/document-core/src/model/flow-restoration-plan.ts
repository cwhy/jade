// SPDX-License-Identifier: MPL-2.0
import { readNeighbours } from "./neighbor-storage.js";
import type { NeighborChunkRead } from "./neighbor-storage.js";
import { isNonEmpty, lastNonEmpty } from "../collections/non-empty.js";
import type { BlockId } from "../types/text.js";
import type { TextPoint } from "../types/selection.js";
import type { ContainerNode, DocumentTopologyNode } from "../types/document.js";
type Item = Extract<ContainerNode, { readonly type: "list_item" }>;
type PlaceBase = {
  readonly parent: BlockId;
  readonly after: BlockId | null;
  readonly before: BlockId | null;
  readonly neighbours?: unknown;
};
// Working records constructed by the engine. Unknown legacy storage admission
// remains separate; this type does not certify a decoded document.
export type SeparatedPlacement = PlaceBase &
  (
    | {
        readonly wrapper?: never;
        readonly side?: never;
        readonly retirement?: never;
        readonly left?: never;
        readonly home?: never;
      }
    | {
        readonly wrapper: Item;
        readonly retirement: string;
        readonly side?: never;
        readonly left?: never;
        readonly home?: never;
      }
    | {
        readonly wrapper: Item;
        readonly retirement: string;
        readonly side: "left";
        readonly left: BlockId;
        readonly home: BlockId;
      }
  );
type ChildUpdate = {
  readonly id: BlockId;
  readonly children: readonly BlockId[];
};
export type FlowRestorationPlan = { readonly parent: ChildUpdate } & (
  | { readonly kind: "paragraph" }
  | { readonly kind: "right-wrapper"; readonly wrapper: Item }
  | {
      readonly kind: "left-wrapper";
      readonly wrapper: Item;
      readonly home: ChildUpdate;
    }
);
type RestoreNode = DocumentTopologyNode & { readonly retiredBy?: string };
export interface FlowRestorationRead extends NeighborChunkRead {
  readonly nodes: Readonly<Record<string, RestoreNode>>;
  readonly boundaries: Readonly<Record<string, Pick<TextPoint, "block">>>;
}
export interface FlowRestorationHost {
  node(id: BlockId): DocumentTopologyNode;
  parent(id: BlockId): ContainerNode | null | undefined;
  fail(message: string): Error;
}
// Resolve and check a complete restoration before applying its child/wrapper
// updates. Retired witnesses are skipped; moved live witnesses require review.
export function planFlowRestoration(
  state: FlowRestorationRead,
  blocks: readonly BlockId[],
  cut: { readonly block: BlockId; readonly marker: string },
  place: SeparatedPlacement,
  { node, parent, fail }: FlowRestorationHost,
): FlowRestorationPlan {
  const neighbours = place.neighbours
      ? readNeighbours(state, place.neighbours)
      : null,
    owner = node(place.parent),
    wrapper = place.wrapper;
  const reject = () =>
    fail("Separated paragraph restoration acquired a structural dependency");
  if (!owner.children) throw reject();
  const siblings = owner.children;
  const survivor = (
    ids: readonly unknown[],
    pick: "first" | "last",
  ): BlockId | null => {
    let found: BlockId | null = null;
    for (const id of ids) {
      if (typeof id !== "string")
        throw Error("Invalid separated paragraph neighbours");
      const n = state.nodes[id];
      if (!n?.live) continue;
      if (parent(n.id)?.id !== owner.id)
        throw fail("Separated paragraph neighbour moved");
      if (found === null || pick === "last") found = n.id;
    }
    return found;
  };
  const after = neighbours
      ? survivor(neighbours.preceding, "last")
      : place.after,
    before = neighbours
      ? survivor(neighbours.following, "first")
      : place.before;
  let at = before === null ? siblings.length : siblings.indexOf(before),
    lineagePlacement = false;
  if (!wrapper && (at < 0 || (siblings[at - 1] ?? null) !== after)) {
    const block = state.boundaries[cut.marker]?.block;
    let root: DocumentTopologyNode | null | undefined =
      block === undefined ? undefined : state.nodes[block];
    while (root && parent(root.id)?.id !== owner.id) root = parent(root.id);
    let last = root;
    while (last?.children && isNonEmpty(last.children))
      last = state.nodes[lastNonEmpty(last.children)];
    const candidate = root ? siblings.indexOf(root.id) + 1 : -1;
    if (
      block !== undefined &&
      blocks.includes(block) &&
      last?.id === block &&
      candidate > 0 &&
      (siblings[candidate] ?? null) === before
    ) {
      at = candidate;
      lineagePlacement = true;
    }
  }
  if (
    !(wrapper
      ? owner.type === "ordered_list" || owner.type === "bullet_list"
      : owner.type === "doc" || owner.type === "cell") ||
    at < 0 ||
    (!lineagePlacement && (siblings[at - 1] ?? null) !== after)
  )
    throw reject();
  let home: ChildUpdate | undefined;
  if (place.side === "left") {
    const homeNode = node(place.home);
    if (!homeNode.children || homeNode.children[0] !== place.left)
      throw fail("Owned left split restoration acquired a dependency");
    home = {
      id: homeNode.id,
      children: [cut.block, ...homeNode.children.slice(1)],
    };
  }
  if (wrapper) {
    const current = state.nodes[wrapper.id];
    if (current?.live || current?.retiredBy !== place.retirement)
      throw fail("Owned split wrapper lifecycle changed");
  }
  const children = [...siblings];
  children.splice(at, 0, wrapper?.id ?? cut.block);
  const parentUpdate = { id: owner.id, children };
  if (!wrapper) return { kind: "paragraph", parent: parentUpdate };
  return home
    ? { kind: "left-wrapper", parent: parentUpdate, wrapper, home }
    : { kind: "right-wrapper", parent: parentUpdate, wrapper };
}
