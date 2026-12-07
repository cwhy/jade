// SPDX-License-Identifier: MPL-2.0
import type { FlowRegion } from "./flow-regions.js";
import type { BoundaryPartitionFamily } from "./boundary-repartition-plan.js";
import type { RetainedBoundaryCut } from "./boundary-retention-state.js";
import type { BlockId } from "../types/text.js";
import type {
  ContainerNode,
  DocumentTopologyNode,
  DocumentTopology,
} from "../types/document.js";
import type { NonEmpty } from "../types/content.js";
import { isNonEmpty } from "../collections/non-empty.js";

type Item = Extract<ContainerNode, { readonly type: "list_item" }>;
type PublicationCut = BoundaryPartitionFamily["cuts"][string] &
  Pick<RetainedBoundaryCut, "wrapper">;
type ChildUpdate = {
  readonly id: BlockId;
  readonly children: readonly BlockId[];
};
export type FlowNodeUpdate =
  | ({ readonly kind: "children" } & ChildUpdate)
  | { readonly kind: "retire"; readonly id: BlockId }
  | {
      readonly kind: "item";
      readonly item: Item & { readonly live: true; readonly placement: string };
    };
export interface FlowPublicationPlan {
  readonly region: FlowRegion;
  readonly updates: readonly FlowNodeUpdate[];
}
interface PublicationHost {
  node(id: BlockId): DocumentTopologyNode;
  fail(message: string): Error;
}
// Plan one region at a time: later regions must see earlier committed sibling
// updates. The region remains immutable; the executor replaces its draft entry.
export function planFlowPublication(
  state: DocumentTopology,
  cuts: Readonly<Record<string, PublicationCut>>,
  region: FlowRegion,
  { node, fail }: PublicationHost,
): FlowPublicationPlan {
  const cut = (id: string | undefined): PublicationCut => {
    const value = id === undefined ? undefined : cuts[id];
    if (!value) throw fail("Flow cut is unavailable");
    return value;
  };
  const container = (id: BlockId): ContainerNode => {
    const n = node(id);
    if (!n.children) throw fail("Flow publication container is unavailable");
    return n;
  };
  const active = region.order.filter((id) => id !== "home" && cut(id).active);
  const blocks: NonEmpty<BlockId> = [
    region.source,
    ...active.map((id) => cut(id).block),
  ];
  const home = region.order
    .slice(0, region.order.indexOf("home"))
    .filter((id) => cut(id).active).length;
  const updates: FlowNodeUpdate[] = [];
  const children = (id: BlockId, values: readonly BlockId[]) =>
    updates.push({ kind: "children", id, children: values });
  if (region.kind === "prose") {
    const old = new Set(region.layout.blocks),
      groups = new Map<BlockId, BlockId[]>();
    let group: BlockId[] | undefined;
    for (const id of blocks) {
      if (old.has(id)) {
        group = [];
        groups.set(id, group);
      }
      if (!group) throw fail("Flow publication source is unavailable");
      group.push(id);
    }
    children(
      region.parent,
      container(region.parent).children.flatMap((id) =>
        old.has(id) ? (groups.get(id) ?? []) : [id],
      ),
    );
    return { region: { ...region, layout: { blocks, home: 0 } }, updates };
  }
  const owner = container(region.list),
    homeNode = container(region.homeItem);
  const start = owner.children.indexOf(region.layout.parentItems[0]);
  const before: BlockId[] = [],
    after: BlockId[] = [],
    placements: Record<string, string | null> = {};
  const wrappers = { ...region.wrappers };
  for (const [i, block] of blocks.entries())
    if (i !== home) {
      const c = cut(active[i < home ? i : i - 1]),
        id = wrappers[c.id] ?? c.wrapper;
      if (id === undefined)
        throw fail("Flow publication wrapper is unavailable");
      wrappers[c.id] = id;
      const placement = state.nodes[id]?.placement ?? c.id;
      updates.push({
        kind: "item",
        item: {
          id,
          type: "list_item",
          live: true,
          children: [block],
          placement,
        },
      });
      placements[id] = placement;
      (i < home ? before : after).push(id);
    }
  const retained = new Set([...before, region.homeItem, ...after]);
  for (const id of [...region.layout.parentItems, ...region.layout.childItems])
    if (!retained.has(id)) updates.push({ kind: "retire", id });
  const parentItems = [
    ...before,
    region.homeItem,
    ...(region.childList ? [] : after),
  ];
  const head = blocks[home];
  if (!isNonEmpty(parentItems) || head === undefined)
    throw fail("Flow publication home is unavailable");
  children(region.list, [
    ...owner.children.slice(0, start),
    ...parentItems,
    ...owner.children.slice(start + region.layout.parentItems.length),
  ]);
  children(region.homeItem, [head, ...region.rest]);
  placements[region.homeItem] = homeNode.placement ?? null;
  if (region.childList)
    children(region.childList, [
      ...after,
      ...container(region.childList).children.slice(
        region.layout.childItems.length,
      ),
    ]);
  return {
    region: {
      ...region,
      wrappers,
      layout: {
        blocks,
        home,
        parentItems,
        childItems: region.childList ? after : [],
      },
      placements,
    },
    updates,
  };
}
