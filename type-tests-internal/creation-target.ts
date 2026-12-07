// SPDX-License-Identifier: MPL-2.0
import {
  prepareCreationTarget,
  type CreationTargetRead,
} from "../packages/document-core/src/model/creation-target.js";
import {
  creationRequiresJoinExpansion,
  type CreationJoinRead,
} from "../packages/document-core/src/model/creation-queries.js";
import type { CreationGeometryHost } from "../packages/document-core/src/model/creation-geometry.js";
import type { ListEnterCommand } from "../packages/document-core/src/model/list-command-plan.js";
import type { PartitionCommand } from "../packages/document-core/src/model/flow-family-query.js";
import type {
  PhysicalTextRestore,
  PhysicalTextRestoreBatch,
  PlainTextInsert,
} from "../packages/document-core/src/types/text-commands.js";
import type { BlockId } from "../packages/document-core/src/types/text.js";

declare const state: CreationTargetRead,
  host: CreationGeometryHost,
  insert: PlainTextInsert,
  list: ListEnterCommand,
  prose: Extract<PartitionCommand, { kind: "proseEnter" }>,
  logical: Extract<PartitionCommand, { kind: "logicalEnter" }>,
  restore: PhysicalTextRestore,
  restoreBatch: PhysicalTextRestoreBatch,
  joinState: CreationJoinRead,
  source: BlockId;

prepareCreationTarget(state, insert, host);
prepareCreationTarget(state, list, host);
prepareCreationTarget(state, prose, host);
prepareCreationTarget(state, restore, host);
// @ts-expect-error Logical Enter keeps its own routing.
prepareCreationTarget(state, logical, host);
// @ts-expect-error A restore batch has no single target to revive.
prepareCreationTarget(state, restoreBatch, host);
// @ts-expect-error Preflight requires a stable gap, not a block identity.
prepareCreationTarget(state, { kind: "insert", at: source }, host);

const expands: boolean = creationRequiresJoinExpansion({
  joinProjection: [{ boundary: "join" }],
  listJoins: { join: { creator: { family: "family" }, right: source } },
  listFamilies: { family: { source } },
  nodes: { [source]: { creation: "birth" } },
  creations: { birth: { active: false, holds: { attachment: true } } },
});
void expands;
// @ts-expect-error A read-only join query cannot append to the projection.
joinState.joinProjection.push({ boundary: "join" });
// @ts-expect-error A read-only join query cannot replace retained creation records.
joinState.creations.birth = { active: true, holds: {} };
