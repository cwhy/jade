// SPDX-License-Identifier: MPL-2.0
import {planFlowRepartition} from '../packages/document-core/src/model/flow-repartition-plan.js';
import type {FlowRepartitionPlan} from '../packages/document-core/src/model/flow-repartition-plan.js';
import type {BlockId,ReplicaId} from '../packages/document-core/src/types/text.js';
declare const block:BlockId, replica:ReplicaId, plan:FlowRepartitionPlan;
planFlowRepartition({source:block,order:['home'],cuts:{}},[],0,()=>0,message=>Error(message));
// @ts-expect-error Repartition always retains its source block.
const empty:FlowRepartitionPlan={blocks:[],segments:[],markers:[],activeBlocks:new Map()};
// @ts-expect-error Structural source identity cannot be a replica.
planFlowRepartition({source:replica,order:['home'],cuts:{}},[],0,()=>0,message=>Error(message));
// @ts-expect-error Consumers cannot change a checked cut/block association.
plan.activeBlocks.set('cut',block);
// @ts-expect-error A text segment needs its structural block as well as pieces.
const missing:FlowRepartitionPlan={...plan,segments:[{pieces:[]}]};
void [empty,missing];
