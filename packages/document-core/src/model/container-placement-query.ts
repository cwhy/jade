// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
import type { SourceSide } from "./source-edge-query.js";
import type {
  ContainerPlacementState,
  PlacementCreation,
  PlacementExtentPort,
  PlacementNeighbor,
  ContainerHome,
  ContainerSlot,
  HomePosition,
  ItemPosition,
  HomePlacement,
} from "./container-placement-state.js";
import { treeParent } from "./tree.js";
function node(state: ContainerPlacementState, id: BlockId) {
  const value = state.nodes[id];
  if (!value) throw Error("Container boundary: unavailable node");
  return value;
}
function container(state: ContainerPlacementState, id: BlockId) {
  const value = node(state, id);
  if (!value.children) throw Error("Container boundary: unavailable container");
  return value;
}
function witness(
  state: ContainerPlacementState,
  id: BlockId | undefined | null,
): PlacementNeighbor | null {
  return id ? { id, placement: node(state, id).placement ?? null } : null;
}
export function rootItem(
  state: ContainerPlacementState,
  scope: BlockId,
  block: BlockId,
): BlockId | null {
  let current = state.nodes[block],
    parent;
  while (current && (parent = treeParent(state, current.id))) {
    if (parent.id === scope)
      return current.type === "list_item" ? current.id : null;
    current = parent;
  }
  return null;
}
export function placementExtent<C extends PlacementCreation>(
  state: ContainerPlacementState<C>,
  parent: BlockId,
  initial: readonly BlockId[],
  roots: (state: ContainerPlacementState<C>, creation: C) => readonly BlockId[],
): readonly BlockId[] {
  const owned = new Set(initial);
  let changed = true;
  while (changed) {
    changed = false;
    const add = (id: BlockId) => {
      if (!owned.has(id)) {
        owned.add(id);
        changed = true;
      }
    };
    for (const family of state.listFamilies
      ? Object.values(state.listFamilies)
      : [])
      if (family.kind === "prose" && owned.has(family.source))
        for (const id of family.layout.blocks) add(id);
    for (const child of state.creations ? Object.values(state.creations) : []) {
      const anchor =
        child.boundary?.sourceEdge?.source || child.boundary?.anchor;
      if (
        child.parent !== parent ||
        child.boundary?.containerEdge ||
        anchor === undefined ||
        !owned.has(anchor)
      )
        continue;
      for (const id of roots(state, child)) add(id);
    }
  }
  return container(state, parent).children.filter(
    (id) => owned.has(id) && state.nodes[id]?.live,
  );
}
export function captureContainerHome<S extends ContainerPlacementState>(
  state: S,
  scope: BlockId,
  extent: PlacementExtentPort<S>,
): ContainerHome {
  const parent = treeParent(state, scope);
  if (!parent || !(parent.type === "doc" || parent.type === "cell"))
    throw Error("Container boundary: unavailable outer home");
  const initial = [
    ...(node(state, parent.id).listInterruptions || []).flatMap((e) => e.roots),
    ...(state.creations ? Object.values(state.creations) : [])
      .filter((r) => r.parent === parent.id && r.boundary?.containerEdge)
      .map((r) => r.root),
  ];
  const independent = new Set(extent(state, parent.id, initial));
  const siblings = parent.children.filter((id) => !independent.has(id)),
    index = siblings.indexOf(scope);
  return {
    parent: parent.id,
    placement: node(state, scope).placement ?? null,
    previous: witness(state, siblings[index - 1]),
    next: witness(state, siblings[index + 1]),
  };
}
export function resolveContainerHome(
  state: ContainerPlacementState,
  scope: BlockId,
  home?: ContainerHome | null,
): HomePosition | null {
  if (!home) return null;
  const parent = container(state, home.parent);
  if (
    parent.children.includes(scope) &&
    (node(state, scope).placement ?? null) === home.placement
  )
    return null;
  const unchanged = (ref: PlacementNeighbor | null): ref is PlacementNeighbor =>
    !!ref &&
    !!state.nodes[ref.id]?.live &&
    parent.children.includes(ref.id) &&
    (node(state, ref.id).placement ?? null) === ref.placement;
  if (unchanged(home.next)) return { target: home.next.id, side: "before" };
  if (unchanged(home.previous))
    return { target: home.previous.id, side: "after" };
  return { gap: home.previous ? "end" : "start" };
}
export function projectContainerHomes(
  rawChildren: readonly BlockId[],
  placements: readonly HomePlacement[],
): readonly BlockId[] {
  const outer = placements.filter(
    (p): p is HomePlacement & { readonly outer: HomePosition } => !!p.outer,
  );
  if (!outer.length) return rawChildren;
  const owned = new Set(outer.flatMap((p) => p.roots)),
    before = new Map<BlockId, BlockId[]>(),
    after = new Map<BlockId, BlockId[]>(),
    start: BlockId[] = [],
    end: BlockId[] = [];
  for (const p of outer) {
    if (p.outer.gap) {
      (p.outer.gap === "start" ? start : end).push(...p.roots);
      continue;
    }
    const map = p.outer.side === "before" ? before : after;
    const group = map.get(p.outer.target) || [];
    group.push(...p.roots);
    map.set(p.outer.target, group);
  }
  const result = [...start];
  for (const id of rawChildren)
    if (!owned.has(id))
      result.push(...(before.get(id) || []), id, ...(after.get(id) || []));
  result.push(...end);
  return result;
}
export function captureContainerSlot<S extends ContainerPlacementState>(
  state: S,
  scope: BlockId,
  source: BlockId,
  extent: PlacementExtentPort<S>,
): ContainerSlot {
  const item = rootItem(state, scope, source),
    siblings = container(state, scope).children,
    index = item === null ? -1 : siblings.indexOf(item);
  if (item === null || index < 0)
    throw Error("Container boundary: missing original item");
  return {
    home: captureContainerHome(state, scope, extent),
    item: witness(state, item)!,
    previous: witness(state, siblings[index - 1]),
    next: witness(state, siblings[index + 1]),
  };
}
function leaf(
  state: ContainerPlacementState,
  id: BlockId,
  side: SourceSide,
): BlockId {
  const current = node(state, id),
    children = current.children?.filter((c) => state.nodes[c]?.live);
  return children?.length
    ? leaf(state, side === "before" ? children[0]! : children.at(-1)!, side)
    : id;
}
export function resolveContainerSlot(
  state: ContainerPlacementState,
  scope: BlockId,
  slot: ContainerSlot | null | undefined,
  target: BlockId,
  side: SourceSide,
): ItemPosition | null {
  const item = rootItem(state, scope, target);
  if (!slot) return item ? { item, target, side } : null;
  const unchanged = (ref: PlacementNeighbor | null): ref is PlacementNeighbor =>
    !!ref &&
    !!state.nodes[ref.id]?.live &&
    container(state, scope).children.includes(ref.id) &&
    (node(state, ref.id).placement ?? null) === ref.placement;
  if (unchanged(slot.item) && item) return { item, target, side };
  if (unchanged(slot.next))
    return {
      item: slot.next.id,
      target: leaf(state, slot.next.id, "before"),
      side: "before",
    };
  if (unchanged(slot.previous))
    return {
      item: slot.previous.id,
      target: leaf(state, slot.previous.id, "after"),
      side: "after",
    };
  return { gap: slot.previous ? "end" : "start", side };
}
