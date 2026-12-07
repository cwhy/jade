// SPDX-License-Identifier: MPL-2.0
import {deriveFlowRegions} from '../packages/document-core/src/model/flow-regions.js';
import type {FlowRegion,FlowRegionDraft,FlowRegionHost} from '../packages/document-core/src/model/flow-regions.js';
import type {DocumentTopology} from '../packages/document-core/src/types/document.js';
import type {BlockId} from '../packages/document-core/src/types/text.js';
declare const block:BlockId, draft:FlowRegionDraft, state:DocumentTopology,host:FlowRegionHost, region:FlowRegion;
deriveFlowRegions(state,draft,host);
// @ts-expect-error Assembly-only member/container fields do not constitute a published region.
const partial:FlowRegion={id:block,source:block,kind:'prose',container:block,members:[block]};
// @ts-expect-error A list region requires wrapper/placement ownership and its full layout.
const list:FlowRegion={id:block,source:block,kind:'list',order:['home'],layout:{blocks:[block],home:0}};
// @ts-expect-error A region cannot publish an empty visible partition.
const empty:FlowRegion={id:block,source:block,kind:'prose',parent:block,order:['home'],layout:{blocks:[],home:0}};
// @ts-expect-error Prose layout has its source at home index zero.
const wrongHome:FlowRegion={id:block,source:block,kind:'prose',parent:block,order:['home'],layout:{blocks:[block],home:1}};
// @ts-expect-error Published member arrays do not expose mutable assembly operations.
region.layout.blocks.push(block);
void [partial,list,empty,wrongHome];

import {planFlowEnter} from '../packages/document-core/src/model/boundary-enter-plan.js';
import type {FlowEnterPlan} from '../packages/document-core/src/model/boundary-enter-plan.js';
declare const enter:FlowEnterPlan;
// @ts-expect-error Both retained and display insertion positions are required.
const incomplete:FlowEnterPlan={localIndex:0};
// @ts-expect-error A published insertion decision cannot be retargeted.
enter.globalIndex=0;
planFlowEnter({order:['home'],cuts:{},layout:{blocks:[block]}},region,{block,offset:0},0,{absolute:()=>0,compare:()=>0,fail:host.fail});
void incomplete;

import type {FlowNodeUpdate} from '../packages/document-core/src/model/flow-publication-plan.js';
// @ts-expect-error A child replacement requires its complete ordered membership.
const missingChildren:FlowNodeUpdate={kind:'children',id:block};
// @ts-expect-error Retiring a wrapper cannot simultaneously publish new children.
const retireWithChildren:FlowNodeUpdate={kind:'retire',id:block,children:[block]};
void [missingChildren,retireWithChildren];
