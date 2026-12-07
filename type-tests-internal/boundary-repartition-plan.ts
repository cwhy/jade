// SPDX-License-Identifier: MPL-2.0
import {planBoundaryRepartition} from '../packages/document-core/src/model/boundary-repartition-plan.js';
import type {BoundaryRepartitionPlan} from '../packages/document-core/src/model/boundary-repartition-plan.js';
import type {BlockId,ReplicaId} from '../packages/document-core/src/types/text.js';
declare const block:BlockId, replica:ReplicaId, plan:BoundaryRepartitionPlan;
planBoundaryRepartition({source:block,order:['home'],cuts:{}},[],0,()=>0,message=>Error(message));
// @ts-expect-error Repartition always retains its source block.
const empty:BoundaryRepartitionPlan={blocks:[],segments:[],markers:[],activeBlocks:new Map()};
// @ts-expect-error Structural source identity cannot be a replica.
planBoundaryRepartition({source:replica,order:['home'],cuts:{}},[],0,()=>0,message=>Error(message));
// @ts-expect-error Consumers cannot change a checked cut/block association.
plan.activeBlocks.set('cut',block);
// @ts-expect-error A text segment needs its structural block as well as pieces.
const missing:BoundaryRepartitionPlan={...plan,segments:[{pieces:[]}]};
void [empty,missing];
