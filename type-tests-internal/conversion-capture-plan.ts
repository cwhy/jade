// SPDX-License-Identifier: MPL-2.0
import {captureTextConversion} from '../packages/document-core/src/model/conversion-capture-plan.js';
import type {CapturedTextConversion,PendingConversionCapture,ConversionCapturePort,ConversionCaptureContext} from '../packages/document-core/src/model/conversion-capture-plan.js';
import type {BlockId,ReplicaId} from '../packages/document-core/src/types/text.js';
declare const block:BlockId,replica:ReplicaId,port:ConversionCapturePort<object>,context:ConversionCaptureContext,pending:PendingConversionCapture;
// @ts-expect-error A pending capture has not passed shape/source admission.
const admitted:CapturedTextConversion=pending;
// @ts-expect-error Selection capture addresses source blocks, not replicas.
captureTextConversion({},block,[replica],'code',context,port);
// @ts-expect-error A capture command can only target Body or code.
captureTextConversion({},block,[block],'image',context,port);
const result=captureTextConversion({},block,[block],'code',context,port);
const parent:BlockId=result.parent;
// @ts-expect-error Captured source windows cannot be changed by consumers.
result.windows[0].right='another';
void [admitted,parent];
import type {ScopedCapturePort,ScopedCaptureEntry} from '../packages/document-core/src/model/conversion-capture-plan.js';
declare const scoped:ScopedCapturePort<object,ScopedCaptureEntry>,entry:ScopedCaptureEntry;
// @ts-expect-error Original owner lookup must return a concrete scope.
const missingScope:typeof scoped={...scoped,originals:()=>[{...entry,scope:null}]};
// @ts-expect-error Direct projection owners use block identities.
const wrongOwners:typeof scoped={...scoped,directOwners:()=>new Map([[block,replica]])};
void [missingScope,wrongOwners];
