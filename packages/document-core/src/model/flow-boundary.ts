// SPDX-License-Identifier: MPL-2.0
import { storeNeighbours } from "./neighbor-storage.js";
import { familyForBoundary } from "./flow-family-query.js";
export { needsFlow } from "./flow-family-query.js";
import { deriveFlowRegions } from "./flow-regions.js";
import { reviewFlowPlacement } from "./flow-placement-review.js";
// Historical text partition order is independent of current paragraph/list
// placement. Public commands still enter through semantic admission.
import { concatPieces } from "../text/pieces.js";
import { planBoundaryRepartition } from "./boundary-repartition-plan.js";
import { planFlowSeparation } from "./flow-separation-plan.js";
import { planFlowPublication } from "./flow-publication-plan.js";
import { planFlowEnter } from "./flow-enter-plan.js";
import { planFlowRestoration } from "./flow-restoration-plan.js";
import { compareErasedBoundaries } from "./boundary-order-query.js";
import type {
  FlowExecutionState,
  FlowExecutionHost,
  FlowExecutionCut,
  OrdinaryPartition,
} from "./flow-boundary-state.js";
import type { PartitionCommand } from "./flow-family-query.js";
import type { BoundaryActive } from "./boundary-retention-state.js";
import type { BlockId, Replica } from "../types/text.js";
import type { TextPoint } from "../types/selection.js";
import type { DocumentTopologyNode } from "../types/document.js";
import type { FlowRegion } from "./flow-regions.js";
export function executeFlowBoundary(
  state: FlowExecutionState,
  intent: PartitionCommand,
  action: string,
  host: FlowExecutionHost,
  ordinary: OrdinaryPartition,
): BoundaryActive {
  const { parent, resolve, fail, write, remember, repartition } = host;
  const existing = familyForBoundary(state, intent, resolve);
  if (!existing) throw fail("Flow partition family is unavailable");
  const initial = structuredClone(existing);
  const node = (id: BlockId) => {
    const n = state.nodes[id];
    if (!n?.live) throw fail("Flow partition is unavailable");
    return n;
  };
  const setChildren = (id: BlockId, children: readonly BlockId[]) => {
    const n = state.nodes[id];
    if (!n?.children) throw fail("Flow container is unavailable");
    write("nodes")[id] = { ...n, children };
  };
  const retireWrapper = (id: BlockId, retiredBy?: string) => {
    const n = state.nodes[id];
    if (!n?.children) throw fail("Flow wrapper is unavailable");
    write("nodes")[id] = {
      ...n,
      live: false,
      children: [],
      ...(retiredBy === undefined ? {} : { retiredBy }),
    };
  };
  const replicaFor = (n: DocumentTopologyNode): Replica => {
    const replica = n.text === undefined ? undefined : state.replicas[n.text];
    if (!replica) throw fail("Flow text replica is unavailable");
    return replica;
  };
  // Returning all paragraphs to one ordinary parent permits the old boundary
  // inverse to run normally. Region-local cuts keep their historical identity.
  const owners = initial.layout.blocks.map((id) => parent(id));
  if (
    initial.kind === "flow" &&
    intent.kind !== "listEnter" &&
    owners.every((n) => n?.id === initial.parent) &&
    (owners[0]?.type === "doc" || owners[0]?.type === "cell")
  ) {
    if (!initial.regions) throw fail("Flow regions are unavailable");
    initial.flowRegions = initial.regions;
    delete initial.regions;
    initial.kind = "prose";
    write("listFamilies")[initial.id] = initial;
    return ordinary(state, intent, action, host);
  }
  const derived = deriveFlowRegions(state, initial, host);
  let family = { ...initial, ...derived };
  const oldLayout = family.layout,
    sourceNodes = oldLayout.blocks.map(node),
    base = new Map<BlockId, number>();
  let total = 0;
  for (const n of sourceNodes) {
    base.set(n.id, total);
    total += replicaFor(n).length;
  }
  const absolute = (id: string) => {
    const m = state.boundaries[id];
    if (!m || !base.has(m.block)) throw fail("Flow marker left its lineage");
    return absolutePoint(m);
  };
  reviewFlowPlacement(family.regions, { node, parent, fail });
  let cut: FlowExecutionCut,
    region: FlowRegion | undefined,
    placementOverride = false;
  if (intent.kind === "listBoundaryActive") {
    const retainedCut = family.cuts[intent.boundary];
    if (!retainedCut || retainedCut.active === intent.active)
      throw fail("Flow cut activation changed");
    cut = retainedCut;
    region = family.regions.find((r) => r.id === cut?.region);
    if (
      (!region ||
        (region.kind === "list" && cut.wrapper === region.homeItem)) &&
      !intent.active
    ) {
      // Cross-region removal may retire only the paragraph and optional wrapper
      // created by this cut. It cannot erase an intervening leaf or foreign item.
      const separation = planFlowSeparation(oldLayout.blocks, cut, {
        root: state.root,
        node,
        parent,
        fail,
      });
      const { host: hostNode, unit, after, before, neighbours } = separation;
      cut = {
        ...cut,
        separatedPlacement: {
          parent: hostNode.id,
          after,
          before,
          neighbours: storeNeighbours(state, neighbours, write),
          ...(separation.kind === "left-wrapper"
            ? {
                wrapper: structuredClone(separation.leftOwner),
                retirement: action,
                side: "left",
                left: separation.left,
                home: separation.wrapper.id,
              }
            : separation.kind === "right-wrapper"
              ? {
                  wrapper: structuredClone(separation.wrapper),
                  retirement: action,
                }
              : {}),
        },
      };
      setChildren(
        hostNode.id,
        hostNode.children.filter((id) => id !== unit),
      );
      if (separation.kind === "right-wrapper")
        retireWrapper(separation.wrapper.id, action);
      if (separation.kind === "left-wrapper") {
        retireWrapper(separation.leftOwner.id, action);
        setChildren(separation.wrapper.id, [
          separation.left,
          ...separation.wrapper.children.slice(1),
        ]);
      }
      placementOverride = true;
    } else if (intent.active && cut.separatedPlacement) {
      const restoration = planFlowRestoration(
        state,
        oldLayout.blocks,
        cut,
        cut.separatedPlacement,
        { node, parent, fail },
      );
      if (restoration.kind === "left-wrapper")
        setChildren(restoration.home.id, restoration.home.children);
      if (restoration.kind !== "paragraph")
        write("nodes")[restoration.wrapper.id] = structuredClone(
          restoration.wrapper,
        );
      setChildren(restoration.parent.id, restoration.parent.children);
      placementOverride = true;
    }
    if (!region && !placementOverride)
      throw fail(
        "Cross-region boundary requires restored placement before Undo",
      );
    if (!placementOverride && region?.kind === "prose" && !intent.active) {
      const i = region.layout.blocks.indexOf(cut.block),
        children = node(region.parent).children;
      if (
        !children ||
        i < 1 ||
        children[children.indexOf(cut.block) - 1] !==
          region.layout.blocks[i - 1]
      )
        throw fail("Flow Undo crosses intervening structure");
    }
    if (
      !placementOverride &&
      !intent.active &&
      region?.kind === "list" &&
      cut.wrapper === region.homeItem
    )
      throw fail(
        "Split wrapper became a moved home item; restore its placement before Undo",
      );
    cut = { ...cut, active: intent.active };
    family.cuts[cut.id] = cut;
  } else {
    const at = resolve(intent.at);
    region = family.regions.find((r) => r.layout.blocks.includes(at.block));
    if (!region) throw fail("Flow Enter left its placement region");
    const id = `${action}:cut`,
      marker = `${action}:flow-cut`;
    remember(marker, at.block, at.offset, intent.at);
    const { localIndex, globalIndex } = planFlowEnter(
      family,
      region,
      at,
      absolutePoint(at),
      {
        absolute,
        compare: (prior) => compareErasedBoundaries(state, prior, marker),
        fail,
      },
    );
    cut = {
      id,
      marker,
      block:
        intent.kind === "listEnter"
          ? (`${action}:list-tail` as BlockId)
          : (`${action}:paragraph` as BlockId),
      wrapper: `${action}:list-item` as BlockId,
      region: region.id,
      active: true,
    };
    family.cuts[id] = cut;
    family.order.splice(globalIndex, 0, id);
    const order = [...region.order];
    order.splice(localIndex, 0, id);
    family.regions = family.regions.map((r) =>
      r === region ? { ...r, order } : r,
    );
  }
  function absolutePoint(at: TextPoint): number {
    const offset = base.get(at.block);
    if (offset === undefined) throw fail("Flow marker left its lineage");
    return offset + at.offset;
  }
  const pieces = concatPieces(...sourceNodes.map((n) => replicaFor(n).pieces)),
    plan = planBoundaryRepartition(family, pieces, total, absolute, fail),
    { blocks } = plan;
  for (const id of blocks)
    if (!state.nodes[id])
      write("nodes")[id] = { id, type: "paragraph", live: false };
  repartition(oldLayout.blocks, plan.segments, action, plan.markers);
  for (const c of Object.values(family.cuts)) {
    const retainedMarker = state.boundaries[c.marker];
    if (!retainedMarker) throw fail("Flow marker left its lineage");
    const { edge, ...marker } = retainedMarker,
      activeBlock = plan.activeBlocks.get(c.id);
    write("boundaries")[c.marker] =
      activeBlock === undefined
        ? marker
        : { ...marker, block: activeBlock, offset: 0, edge: "start" };
  }
  for (const id of oldLayout.blocks)
    if (!blocks.includes(id)) {
      const prior = state.nodes[id];
      if (!prior) throw fail("Flow partition is unavailable");
      write("nodes")[id] = { ...prior, live: false };
    }
  if (placementOverride) {
    family.layout = { blocks, home: 0 };
    family = { ...family, ...deriveFlowRegions(state, family, host) };
  } else {
    for (const [index, region] of family.regions.entries()) {
      const publication = planFlowPublication(state, family.cuts, region, {
        node,
        fail,
      });
      for (const update of publication.updates) {
        switch (update.kind) {
          case "item": {
            const prior = state.nodes[update.item.id];
            if (prior && prior.type !== "list_item")
              throw fail("Flow wrapper identity changed");
            write("nodes")[update.item.id] = { ...prior, ...update.item };
            break;
          }
          case "retire":
            retireWrapper(update.id);
            break;
          case "children":
            setChildren(update.id, update.children);
            break;
        }
      }
      family.regions[index] = publication.region;
    }
  }
  for (const r of family.regions)
    if (r.kind === "list") {
      const pin = family.homePins.find((p) => p.item === r.homeItem),
        i = r.order.indexOf("home");
      if (!pin) throw fail("Flow home pin is unavailable");
      pin.wrappers = { ...pin.wrappers, ...r.wrappers };
      pin.before = [...new Set([...pin.before, ...r.order.slice(0, i)])];
      pin.after = [...new Set([...pin.after, ...r.order.slice(i + 1)])];
    }
  family.layout = { blocks, home: 0 };
  write("listFamilies")[family.id] = family;
  return {
    kind: "listBoundaryActive",
    family: family.id,
    boundary: cut.id,
    active: !cut.active,
  };
}
