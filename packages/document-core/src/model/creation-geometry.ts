// SPDX-License-Identifier: MPL-2.0
import { resolveContainerHome } from "./container-placement-query.js";
import {
  creationExtent,
  retainedParagraphParent,
  reviewCreationScope,
} from "./creation-queries.js";
import { setCreationVisibility } from "./creation-visibility.js";
import { resolveSourceEdge, sameSourceBoundary } from "./source-edge-query.js";
import { treeParent } from "./tree.js";
import type { ContainerNode, NodeMap } from "../types/document.js";
import type { BlockId } from "../types/text.js";
import type { AdjacentWitness } from "./adjacent-creation-state.js";
import type {
  CreationExtentRecord,
  CreationPlacementRead,
  CreationScopeRecord,
} from "./creation-query-state.js";
import type {
  CreationVisibilityHost,
  CreationVisibilityRead,
} from "./creation-visibility.js";
import type {
  SourceBoundary,
  SourceBoundaryState,
} from "./source-edge-query.js";

interface LeafCreationGeometry
  extends CreationExtentRecord, CreationScopeRecord {
  readonly kind: "paragraph" | "code";
  readonly boundary: SourceBoundary & AdjacentWitness;
  readonly acceptedAt: number;
}
interface ContainerCreationGeometry extends CreationExtentRecord {
  readonly kind?: never;
  readonly after: BlockId | null;
  readonly before: BlockId | null;
}
// The geometry reducer works with admitted lineage and placement witnesses.
export type CreationGeometryRecord =
  LeafCreationGeometry | ContainerCreationGeometry;
export interface CreationGeometryRead
  extends CreationPlacementRead, CreationVisibilityRead, SourceBoundaryState {
  readonly nodes: CreationPlacementRead["nodes"] &
    CreationVisibilityRead["nodes"];
  readonly listFamilies: Readonly<
    Record<
      string,
      CreationPlacementRead["listFamilies"][string] &
        SourceBoundaryState["listFamilies"][string]
    >
  >;
  readonly creations: Readonly<Record<string, CreationGeometryRecord>>;
}
export interface CreationGeometryHost extends CreationVisibilityHost {
  fail(message: string): Error;
}

export function isLeafCreation(
  record: CreationGeometryRecord,
): record is LeafCreationGeometry {
  return record.kind === "paragraph" || record.kind === "code";
}

function creationParent(
  state: Pick<CreationPlacementRead, "nodes">,
  id: BlockId,
  fail: CreationGeometryHost["fail"],
): ContainerNode {
  const parent = state.nodes[id];
  if (!parent?.children) throw fail("Creation parent is unavailable");
  return parent;
}

function leafInsertionIndex(
  state: CreationGeometryRead,
  record: LeafCreationGeometry,
  anchor: BlockId,
  children: readonly BlockId[],
  fail: CreationGeometryHost["fail"],
): number {
  const peers = Object.values(state.creations)
    .filter(isLeafCreation)
    .filter(
      (other) =>
        other.parent === record.parent &&
        sameSourceBoundary(other.boundary, record.boundary),
    )
    .sort(
      (a, b) =>
        (record.boundary.side === "after" ? -1 : 1) *
        (a.acceptedAt - b.acceptedAt),
    );
  const index = peers.findIndex((other) => other.id === record.id);
  for (const other of peers.slice(index + 1)) {
    const first = creationExtent(state, other, fail).roots.find((id) =>
      children.includes(id),
    );
    if (first !== undefined) return children.indexOf(first);
  }
  for (const other of peers.slice(0, index).reverse()) {
    const last = creationExtent(state, other, fail).roots.findLast((id) =>
      children.includes(id),
    );
    if (last !== undefined) return children.indexOf(last) + 1;
  }
  return children.indexOf(anchor) + (record.boundary.side === "after" ? 1 : 0);
}

// Only the certified creation can revive a delayed operation's hidden boundary.
export function reviveCreationBoundary(
  state: CreationGeometryRead,
  block: BlockId,
  host: CreationGeometryHost,
): void {
  const node = state.nodes[block];
  if (!node?.creationHidden || node.creation === undefined) return;
  const record = state.creations[node.creation];
  if (!record || !isLeafCreation(record)) return;
  reviewCreationScope(state, record, host.fail);
  if (!creationExtent(state, record, host.fail).members.includes(block))
    throw host.fail("Unknown retained creation boundary");
  setCreationVisibility(state, record.root, true, host);
  setCreationVisibility(state, block, true, host);
  attachCreation(state, record, host);
}

export function attachCreation(
  state: CreationGeometryRead,
  record: CreationGeometryRecord,
  host: CreationGeometryHost,
): void {
  const { roots: extentRoots } = creationExtent(state, record, host.fail);
  const leaf = isLeafCreation(record);
  const roots = leaf
    ? extentRoots.filter((id) => state.nodes[id]?.live)
    : extentRoots;
  const attachedParents = roots
    .map((id) => treeParent(state, id))
    .filter((parent) => parent !== undefined);
  if (attachedParents.length) {
    if (
      attachedParents.length !== roots.length ||
      attachedParents.some(
        (parent) =>
          parent.id !== record.parent &&
          !retainedParagraphParent(state, record, parent),
      )
    )
      throw host.fail("Created family moved outside its retained placement");
    return;
  }

  let parent = creationParent(state, record.parent, host.fail);
  let children = [...parent.children];
  let at: number;
  if (leaf) {
    const {
      containerEdge,
      sourceEdge,
      anchor: storedAnchor,
      side,
    } = record.boundary;
    const anchorId = containerEdge
      ? containerEdge.scope
      : sourceEdge
        ? resolveSourceEdge(state, sourceEdge, side)
        : storedAnchor;
    let anchor = state.nodes[anchorId];
    const owner = anchor?.creation;
    const prerequisite =
      owner === undefined ? undefined : state.creations[owner];
    if (
      anchor?.creationHidden &&
      !anchor.live &&
      prerequisite &&
      isLeafCreation(prerequisite) &&
      prerequisite.parent === record.parent &&
      prerequisite.scope === record.scope &&
      prerequisite.acceptedAt < record.acceptedAt
    ) {
      reviewCreationScope(state, prerequisite, host.fail);
      // Revive the structural boundary without replaying the creator's content.
      setCreationVisibility(state, anchor.id, true, host);
      attachCreation(state, prerequisite, host);
      anchor = state.nodes[anchor.id];
      parent = creationParent(state, record.parent, host.fail);
      children = [...parent.children];
    }

    if (anchor?.live && children.includes(anchor.id)) {
      at = leafInsertionIndex(state, record, anchor.id, children, host.fail);
    } else {
      const home = containerEdge?.slot?.home;
      const position =
        containerEdge &&
        home &&
        resolveContainerHome(state, containerEdge.scope, home);
      if (!position || home?.parent !== parent.id)
        throw host.fail("Paragraph boundary is unavailable");
      // The source list has left this parent. Its outer home retains the gap.
      at = position.target
        ? children.indexOf(position.target) +
          (position.side === "after" ? 1 : 0)
        : position.gap === "start"
          ? 0
          : children.length;
    }
  } else {
    const sibling = record.after === null ? record.before : record.after;
    const index = sibling === null ? -1 : children.indexOf(sibling);
    if (index < 0) throw host.fail("Creation placement boundary changed");
    at = index + (record.after === null ? 0 : 1);
  }
  children.splice(at, 0, ...roots);
  host.write("nodes")[parent.id] = { ...parent, children };
}

export function detachCreation(
  state: Pick<CreationPlacementRead, "nodes" | "listFamilies">,
  record: CreationExtentRecord,
  host: { write(field: "nodes"): NodeMap; fail(message: string): Error },
): void {
  const { roots } = creationExtent(state, record, host.fail);
  for (const id of roots) {
    const parent = treeParent(state, id);
    if (parent)
      host.write("nodes")[parent.id] = {
        ...parent,
        children: parent.children.filter((key) => key !== id),
      };
  }
}
