// SPDX-License-Identifier: MPL-2.0
import type {BodyEnterWitness,LogicalEnterReviewPort} from '../packages/document-core/src/model/conversion-command-shape.js';
import type {LanguageOriginCapturePort,CapturedLanguageOrigin} from '../packages/document-core/src/model/language-owner.js';
import type {BlockId,ReplicaId} from '../packages/document-core/src/types/text.js';
declare const block:BlockId,replica:ReplicaId,enter:LogicalEnterReviewPort<object,BodyEnterWitness>,capture:LanguageOriginCapturePort<object>,origin:CapturedLanguageOrigin;
// @ts-expect-error Anchor resolution must produce a block identity.
const wrongPoint:typeof enter={...enter,resolve:()=>({block:replica})};
// @ts-expect-error Current membership is a list of blocks, not character positions.
const wrongMembers:typeof enter={...enter,members:()=>[1]};
// @ts-expect-error Language memories reference blocks or conversions, not replicas.
const wrongSource:typeof capture={...capture,source:()=>({kind:'block',id:replica})};
// @ts-expect-error Returned source windows are read-only capture results.
origin.windows.push({source:block,left:null,right:null});
void [wrongPoint,wrongMembers,wrongSource];
