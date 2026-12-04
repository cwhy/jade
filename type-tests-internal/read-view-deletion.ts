// SPDX-License-Identifier: MPL-2.0
import { createDocumentReader } from "../packages/document-core/src/document/read-view.js";
import {
  planDeleteBlocks,
  previewBlockDelete,
} from "../packages/document-core/src/commands/block-delete-plan.js";
import type {
  DocumentReadPort,
  DocumentViewState,
} from "../packages/document-core/src/types/read-view.js";
import type { BlockDeletionPlanPort } from "../packages/document-core/src/commands/block-delete-plan.js";
import type {
  DocumentTopology,
  BlockSelection,
  LogicalDocumentView,
  BlockDeletePlan,
  BlockDeletePreview,
  CharacterId,
} from "../packages/document-core/src/types/index.js";
declare const state: DocumentViewState,
  port: DocumentReadPort<DocumentViewState>;
const read = createDocumentReader(port);
const view: LogicalDocumentView = read(state);
type State = DocumentTopology & { epoch: number };
type Witness = { readonly stamp: string };
declare const current: State,
  selection: BlockSelection,
  deletion: BlockDeletionPlanPort<State, Witness>;
const preview: BlockDeletePreview<Witness> = previewBlockDelete(
  current,
  selection,
  deletion,
);
const result: BlockDeletePlan<State, Witness> = planDeleteBlocks(
  current,
  selection,
  deletion,
  { preview },
);
// @ts-expect-error The planner preserves the authority witness, not a generic boolean.
const wrong: BlockDeletePlan<State, boolean> = result;
declare const character: CharacterId;
// @ts-expect-error The view maps block identities, not character identities.
view.sourceId(character);
// @ts-expect-error Text materialization returns immutable view tokens.
view.text(state.root).push({});
void [wrong];
