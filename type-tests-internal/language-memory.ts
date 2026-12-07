// SPDX-License-Identifier: MPL-2.0
import {matchesLanguageExtent,rememberedCodeLanguage} from '../packages/document-core/src/model/language-owner.js';
import type {LanguageMemoryPort,LanguageMemoryState,LanguageMemoryRecord,NativeLanguageMemory,ConversionLanguageMemory} from '../packages/document-core/src/model/language-owner.js';
import type {BlockId,ReplicaId} from '../packages/document-core/src/types/text.js';
declare const state:LanguageMemoryState,host:LanguageMemoryPort<LanguageMemoryState>,block:BlockId,replica:ReplicaId,native:NativeLanguageMemory,conversion:ConversionLanguageMemory;
// @ts-expect-error Conversion and native language ownership cannot share an identity shape.
const wrong:LanguageMemoryRecord = {kind:'textConvert',id:block,type:'code'};
// @ts-expect-error Extent matching uses source blocks, not replicas.
matchesLanguageExtent(state,native,[replica],host);
// @ts-expect-error Only conversions use retained contribution membership.
host.members(state,native);
// @ts-expect-error A remembered source may be absent.
const required:{kind:'block'|'conversion';id:string}=rememberedCodeLanguage(state,block,[block],host);
matchesLanguageExtent(state,conversion,[block],{members:host.members,family:host.family});
void [wrong,required];
