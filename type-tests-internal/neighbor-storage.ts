// SPDX-License-Identifier: MPL-2.0
import {
  readNeighbours,
  storeNeighbours,
  validateNeighborStorage,
} from "../packages/document-core/src/model/neighbor-storage.js";
import type {
  AuthoredNeighbours,
  StoredNeighbours,
  NeighborChunkRead,
} from "../packages/document-core/src/model/neighbor-storage.js";
import type {
  BlockId,
  ReplicaId,
} from "../packages/document-core/src/types/text.js";
declare const state: NeighborChunkRead, block: BlockId, replica: ReplicaId;
declare const write: (
  field: "neighborChunks",
) => Record<string, readonly BlockId[]>;
const authored: AuthoredNeighbours = { preceding: [block], following: [] };
const stored: StoredNeighbours = storeNeighbours(state, authored, write);
const decoded = readNeighbours(state, stored);
// @ts-expect-error Decoded legacy values still require identity admission.
const ids: readonly BlockId[] = decoded.preceding;
// @ts-expect-error Encoded references cannot be re-encoded as node witnesses.
storeNeighbours(state, stored, write);
// @ts-expect-error Placement witnesses refer to nodes, not replicas.
storeNeighbours(state, { preceding: [replica], following: [] }, write);
// @ts-expect-error The decoder does not grant mutation of retained witnesses.
decoded.preceding.push(block);
// @ts-expect-error Chunk output has one explicit representation version.
const wrong: StoredNeighbours = { version: 2, preceding: [], following: [] };
validateNeighborStorage({ nodes: {}, neighborChunks: { n0: [42] } });
void [ids, wrong];
