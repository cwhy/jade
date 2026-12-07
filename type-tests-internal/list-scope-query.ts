// SPDX-License-Identifier: MPL-2.0
import {listScopeSections,selectedListLeaves,retainedItemMembers} from '../packages/document-core/src/model/list-scope-query.js';
import type {BlockId,ReplicaId} from '../packages/document-core/src/types/text.js';
import type {DocumentTopology} from '../packages/document-core/src/types/document.js';
declare const state:DocumentTopology,parent:BlockId,scope:BlockId,selected:ReadonlySet<BlockId>,replica:ReplicaId;
const result=selectedListLeaves(state,parent,scope,selected),sections=listScopeSections(state,parent,scope);
// @ts-expect-error Source selections cannot contain replica identities.
selectedListLeaves(state,parent,scope,new Set([replica]));
// @ts-expect-error Returned source membership is readonly.
result.entries[0]?.leaves.push(scope);
const first:BlockId|undefined=sections[0]?.[0];
// @ts-expect-error A retained membership query cannot authorize a write.
retainedItemMembers(state,scope,selected).add(scope);
void first;
