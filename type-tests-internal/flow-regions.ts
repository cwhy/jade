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
