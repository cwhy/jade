// SPDX-License-Identifier: MPL-2.0
import { reconcileCreationContent } from "../packages/document-core/src/model/creation-content.js";
import type { AdjacentBirth } from "../packages/document-core/src/model/adjacent-creation-state.js";
import type {
  CreationContentHost,
  CreationContentRecord,
  CreationContentState,
} from "../packages/document-core/src/model/creation-content.js";

type OpaqueInverse = NonNullable<unknown>;
declare const record: CreationContentRecord<OpaqueInverse>;
declare const state: CreationContentState<OpaqueInverse>;
declare const host: CreationContentHost<OpaqueInverse>;
declare const ownedState: CreationContentState<AdjacentBirth["contentInverse"]>;

const pending = {
  ...record,
  active: true,
  contentApplied: true,
  contentInverse: null,
} satisfies CreationContentRecord<OpaqueInverse>;

reconcileCreationContent(state, "birth", host);
const inactivePending = { ...pending, contentApplied: false };
// @ts-expect-error A pending birth starts with its content applied.
const invalidPending: CreationContentRecord<OpaqueInverse> = inactivePending;
// @ts-expect-error Null registration cannot reach the content dispatcher.
host.replayContent(pending.contentInverse, "action");
// @ts-expect-error An opaque replay result cannot replace a known empty inverse.
reconcileCreationContent(ownedState, "birth", host);
void invalidPending;
