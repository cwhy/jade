// SPDX-License-Identifier: MPL-2.0
import {validateConversionLanguages} from '../packages/document-core/src/model/conversion-language-review.js';
import type {ConversionLanguageInput,ConversionLanguagePort,PendingLanguageSection} from '../packages/document-core/src/model/conversion-language-review.js';
import type {BlockId,ReplicaId} from '../packages/document-core/src/types/text.js';
declare const input:ConversionLanguageInput,host:ConversionLanguagePort<object>,block:BlockId,replica:ReplicaId,section:PendingLanguageSection;
// @ts-expect-error Source windows remain unknown before recursive admission.
section.windows[0].source;
// @ts-expect-error Pending language sections cannot be empty.
const empty:PendingLanguageSection={kind:'textConvert',parent:block,target:'code',windows:[],edges:[]};
// @ts-expect-error Synchronous review cannot yield between source checks.
const asyncHost:typeof host={...host,admitMembers:async()=>[block]};
// @ts-expect-error Source coverage uses block identities, not replicas.
validateConversionLanguages({},input,[replica],host);
void [empty,asyncHost];
