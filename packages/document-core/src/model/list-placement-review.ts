// SPDX-License-Identifier: MPL-2.0
import { creationProseContainer } from "./creation-queries.js";
import { continuationItem } from "./list-continuation.js";
import type { CreationQueryState } from "./creation-query-state.js";
import type { ListPublicationFamily } from "./list-publication.js";
import type { DocumentTopologyNode, ContainerNode } from "../types/document.js";
import type { BlockId } from "../types/text.js";
import type { NonEmpty } from "../types/content.js";
interface PlacementRead {
  readonly nodes: Readonly<
    Record<string, DocumentTopologyNode & { readonly creationHidden?: string }>
  >;
}
interface PlacementHost {
  parent(id: BlockId): DocumentTopologyNode | null | undefined;
  fail(message: string): Error;
}
interface ProsePlacementFamily {
  readonly source: BlockId;
  readonly parent: BlockId;
  readonly textType?: "code";
  readonly layout: { readonly blocks: NonEmpty<BlockId> };
}
export type ListPlacementFamily = ListPublicationFamily & {
  readonly placements: Readonly<Record<string, string | null>>;
  readonly layout: ListPublicationFamily["layout"] & {
    readonly blocks: NonEmpty<BlockId>;
    readonly home: number;
  };
};
const same = (a: readonly BlockId[], b: readonly BlockId[]) =>
  JSON.stringify(a) === JSON.stringify(b);
// Dependency review of admitted family placement, not decoding/certification of
// the entire family. Independent sibling edits are allowed; crossing a foreign
// sibling during boundary Undo is a structural conflict.
export function reviewProseBoundaryPlacement(
  state: CreationQueryState,
  family: ProsePlacementFamily,
  sourceNodes: readonly Pick<DocumentTopologyNode, "id" | "type">[],
  removing: BlockId | null,
  {
    parent,
    fail,
    scopedBody,
  }: PlacementHost & { scopedBody(block: BlockId): boolean },
): ContainerNode {
  const list = state.nodes[family.parent];
  if (!list?.live) throw fail("List partition target is unavailable");
  const members = new Set(family.layout.blocks);
  if (
    !list.children ||
    !(
      list.type === "doc" ||
      list.type === "cell" ||
      creationProseContainer(state, family.source, list) ||
      continuationItem(state, family.source, list) ||
      (list.type === "list_item" && scopedBody(family.source))
    ) ||
    list.children.indexOf(family.layout.blocks[0]) < 0 ||
    !same(
      list.children.filter((id) => members.has(id)),
      family.layout.blocks,
    ) ||
    sourceNodes.some(
      (node) =>
        node.type !== (family.textType || "paragraph") ||
        parent(node.id)?.id !== list.id,
    )
  )
    throw fail("Prose family acquired a structural dependency");
  if (removing !== null) {
    const right = family.layout.blocks.indexOf(removing),
      at = list.children.indexOf(removing);
    if (right < 1 || list.children[at - 1] !== family.layout.blocks[right - 1])
      throw fail("Prose boundary has intervening structure; review Undo");
  }
  return list;
}
export function reviewListBoundaryPlacement(
  state: PlacementRead,
  family: ListPlacementFamily,
  { parent, fail }: PlacementHost,
): void {
  const node = (id: string) => {
    const value = state.nodes[id];
    if (!value?.live) throw fail("List partition target is unavailable");
    return value;
  };
  const list = node(family.list),
    home = node(family.homeItem),
    layout = family.layout;
  const start = list.children?.indexOf(layout.parentItems[0]) ?? -1;
  const head = layout.blocks[layout.home];
  if (
    !list.children ||
    !home.children ||
    head === undefined ||
    start < 0 ||
    !same(
      list.children.slice(start, start + layout.parentItems.length),
      layout.parentItems,
    ) ||
    parent(home.id)?.id !== list.id ||
    !same(home.children, [
      head,
      ...(family.generatedChildList && state.nodes[family.childList]?.live
        ? [family.childList]
        : []),
      ...family.rest.filter((id) => !state.nodes[id]?.creationHidden),
    ])
  )
    throw fail("List family acquired a structural dependency");
  for (const [id, token] of Object.entries(family.placements))
    if ((node(id).placement ?? null) !== token)
      throw fail("List item placement changed");
  const active = family.order.filter(
    (id) => id !== "home" && family.cuts[id]?.active,
  );
  for (const [i, block] of layout.blocks.entries()) {
    if (i === layout.home) continue;
    const cutId = active[i < layout.home ? i : i - 1];
    const boundary = cutId === undefined ? undefined : family.cuts[cutId];
    if (!boundary) throw fail("List item acquired a structural dependency");
    const wrapper = node(boundary.wrapper);
    if (!wrapper.children || !same(wrapper.children, [block]))
      throw fail("List item acquired a structural dependency");
  }
  const child =
    family.childList &&
    (family.generatedChildList
      ? state.nodes[family.childList]
      : node(family.childList));
  if (
    family.generatedChildList &&
    (!child ||
      (child.type !== "bullet_list" && child.type !== "ordered_list") ||
      child.live !== !!child.children.length)
  )
    throw fail("Generated child list lifecycle changed");
  if (
    child &&
    (!child.children ||
      !same(
        child.children.slice(0, layout.childItems.length),
        layout.childItems,
      ))
  )
    throw fail("First-child boundary placement changed");
}
