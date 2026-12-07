// SPDX-License-Identifier: MPL-2.0
import type {SeparatedPlacement,FlowRestorationPlan} from '../packages/document-core/src/model/flow-restoration-plan.js';
import type {BlockId} from '../packages/document-core/src/types/text.js';
import type {ContainerNode} from '../packages/document-core/src/types/document.js';
declare const block:BlockId,wrapper:Extract<ContainerNode,{type:'list_item'}>, plan:FlowRestorationPlan;
// @ts-expect-error Restoring a captured wrapper requires its retirement identity.
const noRetirement:SeparatedPlacement={parent:block,after:null,before:null,wrapper};
// @ts-expect-error A left-side wrapper needs its left paragraph and home item.
const noHome:SeparatedPlacement={parent:block,after:null,before:null,wrapper,retirement:'action',side:'left'};
if(plan.kind==='paragraph'){
 // @ts-expect-error Plain restoration cannot restore an unrelated wrapper.
 plan.wrapper;
}
if(plan.kind==='right-wrapper'){
 // @ts-expect-error Right-wrapper restoration cannot update a left home item.
 plan.home;
}
void[noRetirement,noHome];
