// SPDX-License-Identifier: MPL-2.0
import { reconcileCreationSource } from "../packages/document-core/src/model/creation-source.js";
import type { AdjacentBirth } from "../packages/document-core/src/model/adjacent-creation-state.js";
import type {
  CreationSourceHost,
  CreationSourceRecord,
  CreationSourceState,
} from "../packages/document-core/src/model/creation-source.js";

declare const loadedState: CreationSourceState<unknown>;
declare const loadedHost: CreationSourceHost<unknown>;
declare const loadedRecord: CreationSourceRecord<unknown>;
type EmptyInverse = AdjacentBirth["sourceInverse"];
declare const knownState: CreationSourceState<EmptyInverse>;
declare const knownHost: CreationSourceHost<EmptyInverse>;

reconcileCreationSource(loadedState, "birth", loadedHost);
reconcileCreationSource(knownState, "birth", knownHost);
// @ts-expect-error The empty-batch port cannot interpret an opaque retained inverse.
reconcileCreationSource(loadedState, "birth", knownHost);
// @ts-expect-error An opaque replay result cannot replace a known empty batch.
reconcileCreationSource(knownState, "birth", loadedHost);
// @ts-expect-error The source reducer cannot read the loaded inverse grammar.
loadedRecord.sourceInverse.intents;
// @ts-expect-error Text visibility masks belong to text claim execution.
loadedHost.write("textMasks");
