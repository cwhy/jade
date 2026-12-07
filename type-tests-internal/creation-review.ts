// SPDX-License-Identifier: MPL-2.0
import {
  reviewCreationScope,
  reviewRetainedCreationPlacement,
  heldCreation,
} from "../packages/document-core/src/model/creation-queries.js";
import type {
  CreationScopeRecord,
  CreationPlacementRead,
} from "../packages/document-core/src/model/creation-query-state.js";
import type { ReplicaId } from "../packages/document-core/src/types/text.js";
declare const state: CreationPlacementRead;
declare const record: CreationScopeRecord;
declare const replica: ReplicaId;
// @ts-expect-error Scope checks cannot change retained placement holds.
record.holds["move"] = true;
// @ts-expect-error Retained member identities are blocks, not text replicas.
reviewCreationScope(state, { ...record, members: [replica] }, Error);
// @ts-expect-error A scope witness alone is not a complete extent for placement review.
reviewRetainedCreationPlacement(state, record, Error);
const active: boolean = heldCreation(record);
void active;
