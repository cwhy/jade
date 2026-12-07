// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
import type { NonEmpty } from "../types/content.js";
import type { DocumentTopology, ContainerNode } from "../types/document.js";
import { mapNonEmpty, lastNonEmpty } from "../collections/non-empty.js";
interface RegionBase {
  readonly id: BlockId;
  readonly source: BlockId;
  readonly order: readonly string[];
}
export type FlowRegion = RegionBase &
  (
    | {
        readonly kind: "prose";
        readonly parent: BlockId;
        readonly layout: {
          readonly blocks: NonEmpty<BlockId>;
          readonly home: 0;
        };
      }
    | {
        readonly kind: "list";
        readonly wrappers: Readonly<Record<string, BlockId | undefined>>;
        readonly homeItem: BlockId;
        readonly list: BlockId;
        readonly rest: readonly BlockId[];
        readonly childList: BlockId | null;
        readonly layout: {
          readonly blocks: NonEmpty<BlockId>;
          readonly home: number;
          readonly parentItems: NonEmpty<BlockId>;
          readonly childItems: readonly BlockId[];
        };
        readonly placements: Readonly<Record<string, string | null>>;
      }
  );
// A legacy promotion may carry an undefined item before flow-family admission.
export interface FlowHomePin {
  readonly item: BlockId | undefined;
  before: string[];
  after: string[];
  wrappers?: Record<string, BlockId | undefined>;
}
interface FlowCut {
  readonly id: string;
  readonly block: BlockId;
  readonly active: boolean;
  wrapper?: BlockId;
  region?: BlockId;
}
// Writable capability for a caller-owned family clone, not a complete stored family.
export interface FlowRegionDraft {
  kind?: string;
  readonly source: BlockId;
  readonly order: readonly string[];
  readonly layout: { readonly blocks: readonly BlockId[] };
  readonly cuts: Record<string, FlowCut>;
  homePins?: FlowHomePin[];
  regions?: FlowRegion[];
  readonly flowRegions?: readonly FlowRegion[];
}
export interface FlowRegionHost {
  parent(id: BlockId): ContainerNode | null | undefined;
  fail(message: string): Error;
}
type ListNode = Extract<
  ContainerNode,
  { readonly type: "ordered_list" | "bullet_list" }
>;
type PlainNode = Extract<
  ContainerNode,
  { readonly type: "doc" | "cell" | "list_item" }
>;
const isList = (n: ContainerNode | null | undefined): n is ListNode =>
  n?.type === "ordered_list" || n?.type === "bullet_list";
const plain = (n: ContainerNode | null | undefined): n is PlainNode =>
  n?.type === "doc" || n?.type === "cell" || n?.type === "list_item";
type Assembly = {
  readonly id: BlockId;
  readonly source: BlockId;
  readonly kind: "prose" | "list";
  readonly container: BlockId;
  readonly members: [BlockId, ...BlockId[]];
};
export function deriveFlowRegions(
  state: DocumentTopology,
  family: FlowRegionDraft,
  { parent, fail }: FlowRegionHost,
): {
  readonly kind: "flow";
  readonly regions: FlowRegion[];
  readonly homePins: FlowHomePin[];
} {
  const pins = (family.homePins ??= []);
  for (const r of [...(family.flowRegions || []), ...(family.regions || [])])
    if (r.kind === "list") {
      let pin = pins.find((p) => p.item === r.homeItem);
      if (!pin) {
        pin = { item: r.homeItem, before: [], after: [], wrappers: {} };
        pins.push(pin);
      }
      const i = r.order.indexOf("home");
      pin.before = [...new Set([...pin.before, ...r.order.slice(0, i)])];
      pin.after = [...new Set([...pin.after, ...r.order.slice(i + 1)])];
    }
  family.kind = "flow";
  // Temporary member/container fields never inhabit a published FlowRegion.
  const assemblies: Assembly[] = [];
  for (const block of family.layout.blocks) {
    const owner = parent(block);
    if (!plain(owner)) throw fail("Unsupported flow placement");
    const list = owner.type === "list_item" ? parent(owner.id) : null;
    const inList = isList(list) && owner.children[0] === block;
    const kind = inList ? "list" : "prose",
      container = inList ? list.id : owner.id;
    const prior = assemblies.at(-1);
    let append =
      !!prior && prior.kind === kind && prior.container === container;
    if (append && prior && inList) {
      const previous = parent(lastNonEmpty(prior.members));
      if (!previous) throw fail("Unsupported flow placement");
      append =
        list.children.indexOf(owner.id) ===
          list.children.indexOf(previous.id) + 1 &&
        previous.children.length === 1 &&
        owner.children.length === 1;
    }
    if (append && prior && !inList)
      append =
        owner.children.indexOf(lastNonEmpty(prior.members)) <
        owner.children.indexOf(block);
    if (append && prior) prior.members.push(block);
    else
      assemblies.push({
        id: block,
        kind,
        source: block,
        container,
        members: [block],
      });
  }
  for (const c of Object.values(family.cuts)) {
    delete c.region;
    c.wrapper ??= `${c.id}:wrapper` as BlockId;
  }
  const atBlock = (id: BlockId) => {
    if (id === family.source) return family.order.indexOf("home");
    const cutId = Object.values(family.cuts).find(
      (c) => c.block === id && c.active,
    )?.id;
    return cutId === undefined ? -1 : family.order.indexOf(cutId);
  };
  const cut = (id: string) => {
    const c = family.cuts[id];
    if (!c) throw fail("Flow cut is unavailable");
    return c;
  };
  family.regions = assemblies.map((r, i): FlowRegion => {
    const start = atBlock(r.source),
      next = assemblies[i + 1],
      end = next ? atBlock(next.source) : family.order.length;
    const cuts = family.order
      .slice(start + 1, end)
      .filter((id) => id !== "home");
    for (const id of cuts) cut(id).region = r.id;
    if (r.kind === "prose")
      return {
        id: r.id,
        kind: r.kind,
        source: r.source,
        parent: r.container,
        order: ["home", ...cuts],
        layout: { blocks: r.members, home: 0 },
      };
    const items = mapNonEmpty(r.members, (id) => {
      const item = parent(id);
      if (item?.type !== "list_item") throw fail("Unsupported flow placement");
      return item;
    });
    const pin = pins.find((pin) =>
      items.some((item) => item.id === pin.item),
    ) || { item: items[0].id, before: [], after: [], wrappers: {} };
    if (!pins.includes(pin)) pins.push(pin);
    const home = items.findIndex((item) => item.id === pin.item),
      homeItem = items[home];
    if (!homeItem) throw fail("Flow home item is unavailable");
    const childId = homeItem.children[1],
      child = childId === undefined ? undefined : state.nodes[childId];
    const childList =
      child?.type === "ordered_list" || child?.type === "bullet_list"
        ? child
        : null;
    if (homeItem.children.length > 1 && !childList)
      throw fail("Flow list has mixed attachments");
    let n = 0,
      index = 0;
    for (const id of cuts) {
      const c = cut(id);
      if (c.active) {
        if (n === home) break;
        n++;
      } else if (n === home && !pin.before.includes(id)) break;
      index++;
    }
    const order = [...cuts.slice(0, index), "home", ...cuts.slice(index)];
    const wrappers = (pin.wrappers ??= {}),
      active = cuts.filter((id) => cut(id).active);
    for (const [i, item] of items.entries())
      if (i !== home) {
        const id = active[i < home ? i : i - 1];
        if (id === undefined) throw fail("Flow wrapper cut is unavailable");
        wrappers[id] = item.id;
      }
    return {
      id: r.id,
      kind: r.kind,
      source: r.source,
      order,
      wrappers: { ...wrappers },
      homeItem: homeItem.id,
      list: r.container,
      rest: homeItem.children.slice(1),
      childList: childList?.id ?? null,
      layout: {
        blocks: r.members,
        home,
        parentItems: mapNonEmpty(items, (item) => item.id),
        childItems: [],
      },
      placements: Object.fromEntries(
        items.map((item) => [item.id, item.placement ?? null]),
      ),
    };
  });
  return { kind: "flow", regions: family.regions, homePins: pins };
}
