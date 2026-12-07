// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
import type { ContainerNode, DocumentTopologyNode } from "../types/document.js";
import type { NonEmpty } from "../types/content.js";
import { isNonEmpty } from "../collections/non-empty.js";
import type {
  BoundaryPartitionFamily,
  BoundaryRepartitionPlan,
} from "./boundary-repartition-plan.js";
type PublicationNode = DocumentTopologyNode & {
  readonly creationHidden?: string;
};
interface PublicationRead {
  readonly nodes: Readonly<Record<string, PublicationNode>>;
}
interface PublicationHost {
  write(field: "nodes"): Record<string, PublicationNode>;
  fail(message: string): Error;
}
export type ListPublicationFamily = Pick<BoundaryPartitionFamily, "order"> & {
  readonly cuts: Readonly<
    Record<
      string,
      BoundaryPartitionFamily["cuts"][string] & { readonly wrapper: BlockId }
    >
  >;
  readonly list: BlockId;
  readonly homeItem: BlockId;
  readonly rest: readonly BlockId[];
  readonly layout: {
    readonly parentItems: NonEmpty<BlockId>;
    readonly childItems: readonly BlockId[];
  };
} & (
    | { readonly generatedChildList: true; readonly childList: BlockId }
    | {
        readonly generatedChildList?: never;
        readonly childList: BlockId | null;
      }
  );
export interface ListPublicationResult {
  readonly layout: {
    readonly blocks: NonEmpty<BlockId>;
    readonly parentItems: NonEmpty<BlockId>;
    readonly childItems: readonly BlockId[];
    readonly home: number;
  };
  readonly placements: Readonly<Record<string, string | null>>;
}
// Publish one admitted ordinary-list partition after text/marker repartition.
// Reads observe staged writes; generated child-list visibility affects the home
// item's children later in this same operation. This is not snapshot admission.
export function publishListPartition(
  state: PublicationRead,
  family: ListPublicationFamily,
  plan: BoundaryRepartitionPlan,
  action: string,
  { write, fail }: PublicationHost,
): ListPublicationResult {
  const container = (id: BlockId): ContainerNode => {
    const node = state.nodes[id];
    if (!node?.children)
      throw fail("List publication container is unavailable");
    return node;
  };
  const children = (id: BlockId, values: readonly BlockId[]) => {
    write("nodes")[id] = { ...container(id), children: values };
  };
  const cut = (id: string | undefined) => {
    const value = id === undefined ? undefined : family.cuts[id];
    if (!value) throw fail("List publication cut is unavailable");
    return value;
  };
  const list = container(family.list),
    homeNode = container(family.homeItem);
  const childList = family.childList ? container(family.childList) : null;
  const start = list.children.indexOf(family.layout.parentItems[0]);
  const active = [...plan.activeBlocks.keys()];
  let home = 0;
  for (const id of family.order) {
    if (id === "home") break;
    if (cut(id).active) home++;
  }
  const before: BlockId[] = [],
    after: BlockId[] = [],
    placements: Record<string, string | null> = {};
  for (const [i, block] of plan.blocks.entries()) {
    if (i === home) continue;
    const boundary = cut(active[i < home ? i : i - 1]),
      id = boundary.wrapper;
    const existing = state.nodes[id];
    if (existing && existing.type !== "list_item")
      throw fail("List publication wrapper changed");
    const placement = existing?.placement ?? action;
    write("nodes")[id] = {
      ...existing,
      id,
      type: "list_item",
      live: true,
      children: [block],
      placement,
    };
    placements[id] = placement;
    (i < home ? before : after).push(id);
  }
  for (const boundary of Object.values(family.cuts)) {
    if (!plan.activeBlocks.has(boundary.id) && state.nodes[boundary.wrapper])
      write("nodes")[boundary.wrapper] = {
        ...container(boundary.wrapper),
        live: false,
        children: [],
      };
  }
  const parentItems = [...before, family.homeItem, ...(childList ? [] : after)];
  const head = plan.blocks[home];
  if (!isNonEmpty(parentItems) || head === undefined)
    throw fail("List publication home is unavailable");
  children(family.list, [
    ...list.children.slice(0, start),
    ...parentItems,
    ...list.children.slice(start + family.layout.parentItems.length),
  ]);
  if (childList) {
    const next = [
      ...after,
      ...childList.children.slice(family.layout.childItems.length),
    ];
    write("nodes")[childList.id] = {
      ...container(childList.id),
      children: next,
      ...(family.generatedChildList ? { live: !!next.length } : {}),
    };
  }
  children(family.homeItem, [
    head,
    ...(family.generatedChildList && container(family.childList).live
      ? [family.childList]
      : []),
    ...family.rest.filter((id) => !state.nodes[id]?.creationHidden),
  ]);
  placements[family.homeItem] = homeNode.placement ?? null;
  return {
    layout: {
      blocks: plan.blocks,
      parentItems,
      childItems: childList ? after : [],
      home,
    },
    placements,
  };
}
