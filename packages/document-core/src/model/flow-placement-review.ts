// SPDX-License-Identifier: MPL-2.0
import type { FlowRegion } from "./flow-regions.js";
import type { BlockId } from "../types/text.js";
import type { DocumentTopologyNode, ContainerNode } from "../types/document.js";
export interface FlowPlacementRead {
  // Placement-map keys are read witnesses. The host verifies lookup/liveness;
  // this capability cannot allocate or mutate structural identities.
  node(id: string): DocumentTopologyNode;
  parent(id: BlockId): ContainerNode | null | undefined;
  fail(message: string): Error;
}
const equal = (a: readonly BlockId[], b: readonly BlockId[]) =>
  a.length === b.length && a.every((id, i) => id === b[i]);
// Check only participating regions. Independent siblings remain untouched and
// moved wrappers or newly acquired attachments require review.
export function reviewFlowPlacement(
  regions: readonly FlowRegion[],
  { node, parent, fail }: FlowPlacementRead,
): void {
  for (const r of regions) {
    if (r.kind === "prose") {
      const owner = node(r.parent),
        members = new Set(r.layout.blocks);
      if (
        (owner.type !== "doc" &&
          owner.type !== "cell" &&
          owner.type !== "list_item") ||
        !equal(
          owner.children.filter((id) => members.has(id)),
          r.layout.blocks,
        ) ||
        r.layout.blocks.some((id) => parent(id)?.id !== owner.id)
      )
        throw fail("Flow prose placement changed");
      continue;
    }
    const owner = node(r.list),
      home = node(r.homeItem),
      head = r.layout.blocks[r.layout.home];
    if (!owner.children || !home.children || head === undefined)
      throw fail("Flow list placement changed");
    const children = home.children,
      siblings = owner.children;
    const start = siblings.indexOf(r.layout.parentItems[0]);
    if (
      start < 0 ||
      !equal(
        siblings.slice(start, start + r.layout.parentItems.length),
        r.layout.parentItems,
      ) ||
      children.length !== r.rest.length + 1 ||
      children[0] !== head ||
      !r.rest.every((id, i) => id === children[i + 1])
    )
      throw fail("Flow list placement changed");
    for (const [id, token] of Object.entries(r.placements))
      if ((node(id).placement ?? null) !== token)
        throw fail("Flow wrapper moved");
    for (const [i, block] of r.layout.blocks.entries())
      if (i !== r.layout.home) {
        const item = parent(block);
        if (!item || item.children.length !== 1 || item.children[0] !== block)
          throw fail("Flow wrapper acquired attachments");
      }
    if (r.childList) {
      const children = node(r.childList).children;
      if (
        !children ||
        !equal(
          children.slice(0, r.layout.childItems.length),
          r.layout.childItems,
        )
      )
        throw fail("Flow child placement changed");
    }
  }
}
