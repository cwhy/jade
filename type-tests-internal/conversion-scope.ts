// SPDX-License-Identifier: MPL-2.0
import {projectListScope} from '../packages/document-core/src/model/conversion-scope.js';
import type {ListDisplayRun,ListDisplayPlacement} from '../packages/document-core/src/model/conversion-scope.js';
import type {ListPresentationState} from '../packages/document-core/src/model/list-presentation-state.js';
import type {BlockId,ReplicaId} from '../packages/document-core/src/types/text.js';
declare const state:ListPresentationState,parent:BlockId,scope:BlockId,replica:ReplicaId;
// @ts-expect-error Display roots are blocks, not text replicas.
const placement:ListDisplayPlacement={roots:[replica]};
// @ts-expect-error A numbered run requires its start number.
const missing:ListDisplayRun={id:scope,type:'ordered_list',live:true,children:[],sourceList:scope,markers:[],projectionNodes:{}};
const result=projectListScope(state,parent,scope,[]);
// @ts-expect-error Display results cannot be used as a mutable stored ordering.
result.push(scope);
const node=result[0];
if(node&&typeof node!=='string'){
 // @ts-expect-error Published run marker arrays are readonly.
 node.markers.push({id:scope,type:'bullet_list'});
}
void [placement,missing];
