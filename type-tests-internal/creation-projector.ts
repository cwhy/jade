// SPDX-License-Identifier: MPL-2.0
import { projectCreations } from "../packages/document-core/src/model/creation-projector.js";
import { creationExtent } from "../packages/document-core/src/model/creation-queries.js";
import type { AdjacentBirth } from "../packages/document-core/src/model/adjacent-creation-state.js";
import type { CreationContentHost } from "../packages/document-core/src/model/creation-content.js";
import type {
  CreationProjectorPredecessor,
  CreationProjectorState,
} from "../packages/document-core/src/model/creation-projector.js";
import type { CreationExtentRecord } from "../packages/document-core/src/model/creation-query-state.js";
import type { BlockId } from "../packages/document-core/src/types/text.js";

type OpaqueInverse = NonNullable<unknown>;
declare const state: CreationProjectorState<OpaqueInverse>;
declare const host: CreationContentHost<OpaqueInverse>;
declare const createContentHost: () => CreationContentHost<OpaqueInverse>;
declare const adjacentState: CreationProjectorState<
  AdjacentBirth["contentInverse"]
>;
declare const owner: BlockId;
declare const record: CreationExtentRecord;

const predecessor = {
  nodes: state.nodes,
  creations: state.creations,
  listFamilies: state.listFamilies,
  replicas: { replica: { owner } },
} satisfies CreationProjectorPredecessor;
projectCreations(state, predecessor, host, createContentHost);
projectCreations(state, undefined, host, createContentHost);
const ownerless = { ...predecessor, replicas: { replica: { length: 1 } } };
// @ts-expect-error A changed replica identifies an affected block by its owner.
projectCreations(state, ownerless, host, createContentHost);
// @ts-expect-error An opaque replay result cannot replace an owned empty inverse.
projectCreations(adjacentState, predecessor, host, createContentHost);
const node = state.nodes[owner];
if (node) {
  // @ts-expect-error Projection observes nodes and writes through the staged host.
  node.live = true;
}
const family = creationExtent(state, record, host.fail).f;
if (family) {
  // @ts-expect-error This retained family exposes a readonly block layout.
  family.layout.blocks = [owner];
  const cut = family.cuts["cut"];
  if (cut) {
    // @ts-expect-error Cut ownership is readonly through the visibility projection.
    cut.active = false;
  }
}
