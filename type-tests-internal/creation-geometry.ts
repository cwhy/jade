// SPDX-License-Identifier: MPL-2.0
import {
  attachCreation,
  detachCreation,
  reviveCreationBoundary,
} from "../packages/document-core/src/model/creation-geometry.js";
import type {
  CreationGeometryHost,
  CreationGeometryRead,
  CreationGeometryRecord,
} from "../packages/document-core/src/model/creation-geometry.js";
import type { AdjacentBirth } from "../packages/document-core/src/model/adjacent-creation-state.js";
import type { ContainerEdge } from "../packages/document-core/src/model/container-placement-state.js";
import type {
  CreationExtentRecord,
  CreationPlacementRead,
} from "../packages/document-core/src/model/creation-query-state.js";
import type { SourceBoundaryState } from "../packages/document-core/src/model/source-edge-query.js";
import type {
  BlockId,
  ReplicaId,
} from "../packages/document-core/src/types/text.js";

declare const state: CreationGeometryRead,
  host: CreationGeometryHost,
  leaf: AdjacentBirth,
  extent: CreationExtentRecord,
  placement: CreationPlacementRead,
  source: SourceBoundaryState,
  edge: ContainerEdge,
  block: BlockId,
  replica: ReplicaId;

const { kind: _kind, ...identities } = extent;
const container = {
  ...identities,
  after: null,
  before: block,
} satisfies CreationGeometryRecord;
attachCreation(state, leaf, host);
attachCreation(state, container, host);
reviveCreationBoundary(state, block, host);
detachCreation(placement, extent, { fail: host.fail, write: host.write });

const { boundary: _boundary, ...leafWithoutBoundary } = leaf;
// @ts-expect-error A leaf birth must retain its insertion boundary.
attachCreation(state, leafWithoutBoundary, host);
const boundaryWithoutSource = {
  anchor: block,
  side: leaf.boundary.side,
  containerEdge: edge,
};
// @ts-expect-error A retained container edge requires a source edge.
attachCreation(state, { ...leaf, boundary: boundaryWithoutSource }, host);
const { acceptedAt: _acceptedAt, ...leafWithoutOrdinal } = leaf;
// @ts-expect-error A leaf birth must retain its ordering ordinal.
attachCreation(state, leafWithoutOrdinal, host);
const { before: _before, ...containerWithoutWitness } = container;
// @ts-expect-error Container geometry requires its sibling witnesses.
attachCreation(state, containerWithoutWitness, host);
// @ts-expect-error Reviving a boundary requires a block identity.
reviveCreationBoundary(state, replica, host);
// @ts-expect-error Leaf placement needs retained source order and active cuts.
attachCreation({ ...state, listFamilies: placement.listFamilies }, leaf, host);
// @ts-expect-error Leaf placement also needs the current creation extent layout.
attachCreation({ ...state, listFamilies: source.listFamilies }, leaf, host);
// @ts-expect-error Geometry cannot modify creation activity or inverses.
host.write("creations");
// @ts-expect-error Geometry cannot edit backing text runs.
host.write("runs");
