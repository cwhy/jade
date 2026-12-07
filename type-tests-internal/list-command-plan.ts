// SPDX-License-Identifier: MPL-2.0
import {planListEnter} from '../packages/document-core/src/model/list-command-plan.js';
import {lastNonEmpty} from '../packages/document-core/src/collections/non-empty.js';
import type {ListCommandState,ListCommandPort,ListPlanIntent,ListPlanResult} from '../packages/document-core/src/model/list-command-plan.js';
import type {TextSelection,CellSelection,StableGap} from '../packages/document-core/src/types/selection.js';
declare const state:ListCommandState,host:ListCommandPort<ListCommandState,{id:string}>,range:TextSelection,cells:CellSelection,gap:StableGap;
const result=planListEnter(state,range,{id:'enter'},host);
// @ts-expect-error List text commands cannot consume a grid selection.
planListEnter(state,cells,{id:'enter'},host);
// @ts-expect-error A batched list command always contains an effect.
const empty:ListPlanIntent={kind:'batch',intents:[]};
// @ts-expect-error A no-op cannot claim to update the selection.
const noop:ListPlanResult<ListCommandState>={intent:null,state,after:gap,selection:{epoch:1,anchor:gap,focus:gap}};
// @ts-expect-error Enter requires a captured gap, not an arbitrary block name.
const enter:ListPlanIntent={kind:'listEnter',at:'paragraph'};
// @ts-expect-error Last-element access requires a nonempty witness.
lastNonEmpty([]);
// @ts-expect-error Boundary retention identifies the cut and its family.
const hold:ListPlanIntent={kind:'batch',intents:[{kind:'listHold',family:'family'}]};
void [result,empty,noop,enter,hold];
