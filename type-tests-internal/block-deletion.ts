// SPDX-License-Identifier: MPL-2.0
import type {
  BlockDeletionInverse,
  BlockDeletionRecord,
  BlockDeletionRestored,
  BlockDeletionRetired,
  BlockReplacement,
  DeletionLocation,
  DeletionLocations,
  PreparedBlockDeleteIntent,
  PreparedBlockDeletion,
} from "../packages/document-core/src/model/block-deletion-state.js";
import type { RetainedForestHost } from "../packages/document-core/src/model/retained-forest-state.js";
declare const record: BlockDeletionRecord, location: DeletionLocation,
  replacement: BlockReplacement, prepared: PreparedBlockDeletion,
  restored: BlockDeletionRestored, host: RetainedForestHost;
const deleted: BlockDeletionRetired = {kind: "blockDeletionActive", active: false, expected: "actor:1", record, placeholders: [replacement]};
const ready: PreparedBlockDeleteIntent = {...restored, prepared};
// @ts-expect-error Re-deletion requires authority preparation, not just a retained record.
const unprepared: PreparedBlockDeleteIntent = restored;
// @ts-expect-error Deleted blocks require their retirement owner for restoration.
const ownerless: BlockDeletionInverse = {kind: "blockDeletionActive", active: false, record, placeholders: []};
// @ts-expect-error A retained record uses one location representation, never both.
const ambiguous: DeletionLocations = {location, locations: [location]};
// @ts-expect-error Legacy and current replacement representations cannot be mixed.
const mixed: BlockDeletionRetired = {...deleted, placeholder: replacement};
// @ts-expect-error The deletion port cannot mutate formatting or text-run ownership.
host.write("runs");
void [ready, unprepared, ownerless, ambiguous, mixed];
