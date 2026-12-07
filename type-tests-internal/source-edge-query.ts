// SPDX-License-Identifier: MPL-2.0
import {retainedWindowsContain} from '../packages/document-core/src/model/source-edge-query.js';
import type {SourceFamilyRead} from '../packages/document-core/src/model/source-edge-query.js';
import type {BlockId,ReplicaId} from '../packages/document-core/src/types/text.js';
declare const state:SourceFamilyRead,block:BlockId,replica:ReplicaId;
// @ts-expect-error A retained source window requires both exterior fence sides.
retainedWindowsContain(state,[{source:block,left:null}],new Set([block]),block);
// @ts-expect-error Retained membership addresses blocks, not text replicas.
retainedWindowsContain(state,[],new Set([block]),replica);
// @ts-expect-error Visibility is a membership capability, not a raw list.
retainedWindowsContain(state,[],[block],block);
// @ts-expect-error Retained cut ordering is not mutable through this query state.
state.listFamilies.example!.order.push('cut');
