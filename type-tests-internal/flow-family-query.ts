// SPDX-License-Identifier: MPL-2.0
import {familyForBoundary, needsFlow} from '../packages/document-core/src/model/flow-family-query.js';
import type {PartitionCommand, FlowQueryState} from '../packages/document-core/src/model/flow-family-query.js';
import type {StableGap,TextPoint} from '../packages/document-core/src/types/selection.js';
import type {BlockId,ReplicaId} from '../packages/document-core/src/types/text.js';
declare const state:FlowQueryState, at:StableGap, block:BlockId, replica:ReplicaId, resolve:(gap:StableGap)=>TextPoint;
const family=familyForBoundary(state,{kind:'listEnter',at},resolve);
needsFlow(state,{kind:'proseEnter',at},()=>null,resolve);
// @ts-expect-error An Enter requires its stable text boundary.
const noGap:PartitionCommand={kind:'proseEnter'};
// @ts-expect-error Undo activation requires a boundary and active value.
const noBoundary:PartitionCommand={kind:'listBoundaryActive',family:'family'};
// @ts-expect-error Family membership is structural block identity.
familyForBoundary({listFamilies:{one:{layout:{blocks:[replica]}}}},{kind:'listEnter',at},resolve);
// @ts-expect-error A lookup can return no matching retained family.
const certain:NonNullable<typeof family>=family;
const custom=familyForBoundary({listFamilies:{one:{layout:{blocks:[block]},custom:'preserved' as const}}},{kind:'listEnter',at},resolve);
const preserved:'preserved'|undefined=custom?.custom;
void [noGap,noBoundary,certain,preserved];
