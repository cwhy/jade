// SPDX-License-Identifier: MPL-2.0
import type {FlowSeparationPlan} from '../packages/document-core/src/model/flow-separation-plan.js';
declare const plan:FlowSeparationPlan;
if(plan.kind==='paragraph'){
 // @ts-expect-error Plain paragraph separation does not retire a list wrapper.
 plan.wrapper;
}
if(plan.kind==='right-wrapper'){
 // @ts-expect-error Right-wrapper separation cannot substitute a left owner.
 plan.leftOwner;
}
if(plan.kind==='left-wrapper'){
 const {leftOwner,...missing}=plan;
 // @ts-expect-error A left-wrapper plan needs both independently identified owners.
 const incomplete:FlowSeparationPlan=missing;
 void [leftOwner,incomplete];
}
// @ts-expect-error A checked placement plan cannot be retargeted by a consumer.
plan.unit=plan.host.id;
