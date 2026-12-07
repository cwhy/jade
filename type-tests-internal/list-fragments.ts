// SPDX-License-Identifier: MPL-2.0
import {fragmentItem} from '../packages/document-core/src/model/list-fragments.js';
import type {ItemFragment} from '../packages/document-core/src/model/list-fragments.js';
import type {ListPresentationState} from '../packages/document-core/src/model/list-presentation-state.js';
import type {BlockId,ReplicaId} from '../packages/document-core/src/types/text.js';
declare const state:ListPresentationState,item:BlockId,replica:ReplicaId;
const result=fragmentItem(state,item,[item]);
// @ts-expect-error An empty fragment has no usable block identity.
const id:BlockId=result.id;
// @ts-expect-error Selection members are block identities, not replicas.
fragmentItem(state,item,[replica]);
// @ts-expect-error A fragment with no content cannot continue an item.
const invalid:ItemFragment={id:null,nodes:{},continuation:true};
// @ts-expect-error Display shells cannot be mutated by their consumers.
result.nodes[item]?.children.push(item);
void [id,invalid];
