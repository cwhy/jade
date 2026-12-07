// SPDX-License-Identifier: MPL-2.0
import type { AdjacentParagraphIntent, AdjacentParagraphPlan, AdjacentPlanPort, AdjacentState } from "../packages/document-core/src/commands/adjacent-plan.js";
import type { ContainerEdge } from "../packages/document-core/src/model/container-placement-state.js";
import type { DisplaySlot } from "../packages/document-core/src/model/display-placement-state.js";
import type { BlockId } from "../packages/document-core/src/types/text.js";
import { planAdjacentParagraph } from "../packages/document-core/src/commands/adjacent-plan.js";
declare const edge:ContainerEdge,display:DisplaySlot,block:BlockId,state:AdjacentState,port:AdjacentPlanPort<AdjacentState>;
// @ts-expect-error An outer-container witness requires its retained text source fence.
const noSource:AdjacentParagraphIntent={kind:"insertAdjacentParagraph",block,side:"after",containerEdge:edge};
// @ts-expect-error Observed display placement cannot omit its captured container slot.
const noSlot:ContainerEdge={parent:block,scope:block,conversion:"conversion",display};
// @ts-expect-error Reusing a neighboring paragraph cannot also submit a creation command.
const both:AdjacentParagraphPlan<AdjacentState>={state,selection:{epoch:1,anchor:{codec:3,boundary:"a"},focus:{codec:3,boundary:"a"}},intent:{kind:"insertAdjacentParagraph",block,side:"after"}};
// @ts-expect-error Placement side has no ambiguous numeric direction.
planAdjacentParagraph(state,block,port,{side:1});
// @ts-expect-error An adjacent-insertion port cannot issue text erasure.
port.apply(state,{kind:"delete",ids:[]});
void [noSource,noSlot,both];
