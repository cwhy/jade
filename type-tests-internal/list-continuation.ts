// SPDX-License-Identifier: MPL-2.0
import {continuationItem,logicalContainerId} from '../packages/document-core/src/model/list-continuation.js';
import {isRetainedListSuffix} from '../packages/document-core/src/model/list-suffix.js';
import type {ContinuationTopology,ContinuationNode} from '../packages/document-core/src/model/list-continuation.js';
import type {BlockId,ReplicaId} from '../packages/document-core/src/types/text.js';
declare const state:ContinuationTopology,block:BlockId,replica:ReplicaId;
const item=continuationItem(state,block);
if(item){const kind:'list_item'=item.type;const children:readonly BlockId[]=item.children;void [kind,children];}
// @ts-expect-error A continuation lookup can find no logical item.
const certain:NonNullable<typeof item>=item;
// @ts-expect-error Source containers use block identity, not text-replica identity.
const node:ContinuationNode={id:block,type:'list_item',live:true,children:[],sourceContainer:replica};
// @ts-expect-error Attachment checks consume block IDs.
isRetainedListSuffix(state,[replica]);
// @ts-expect-error The helper does not mutate a caller's topology.
state.nodes[block]={id:block,type:'paragraph',live:true};
logicalContainerId(item);
void [certain,node];
