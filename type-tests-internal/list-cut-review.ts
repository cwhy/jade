// SPDX-License-Identifier: MPL-2.0
import {reviewListCutLedger} from '../packages/document-core/src/model/list-cut-review.js';
import type {ListCutStorageRead,ListCutIdentities} from '../packages/document-core/src/model/list-cut-review.js';
import type {RetainedBoundaryFamily} from '../packages/document-core/src/model/boundary-retention-state.js';
declare const input:unknown,state:ListCutStorageRead,seen:ListCutIdentities;
reviewListCutLedger(state,input,seen);
// @ts-expect-error A partial identity/layout review does not certify an entire family.
const full:RetainedBoundaryFamily=input;
// @ts-expect-error Read capabilities do not permit mutation of the document.
state.nodes.source={};
// @ts-expect-error Nodes alone cannot establish boundary identity availability.
reviewListCutLedger({nodes:state.nodes},input,seen);
// @ts-expect-error Shared identity registries contain textual IDs.
seen.blocks.add(4);
void full;
