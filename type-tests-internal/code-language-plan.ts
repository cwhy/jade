// SPDX-License-Identifier: MPL-2.0
import {planCodeLanguage} from '../packages/document-core/src/model/code-language-plan.js';
import type {CodeLanguageTarget,CodeLanguagePlan,CodeLanguagePlanPort} from '../packages/document-core/src/model/code-language-plan.js';
import type {LanguageFields,CodeLanguageIntent} from '../packages/document-core/src/types/code-language.js';
import type {BlockId} from '../packages/document-core/src/types/text.js';
type Record=LanguageFields & {readonly id:string;readonly retained:string};
declare const state:{revision:number},host:CodeLanguagePlanPort<typeof state,Record>,intent:CodeLanguageIntent,block:BlockId;
const plan=planCodeLanguage(state,intent,'action',host);
if(plan.kind === 'write'){const metadata:string=plan.record.retained;void metadata;}
else {
  // @ts-expect-error An unchanged automatic choice cannot supply a record to write.
  plan.record;
}
// @ts-expect-error Converted targets need a parent for their displayed extent.
const incomplete:CodeLanguageTarget<Record>={kind:'conversion',conversion:'c',record:{id:'c',retained:'x'}};
// @ts-expect-error Automatic detection requires its captured revision.
planCodeLanguage(state,{kind:'codeLanguageAuto',block,language:'python'},'a',host);
// @ts-expect-error A write plan must carry an owned language inverse, not an empty batch.
const wrong:CodeLanguagePlan<Record>={kind:'write',record:{id:'c',retained:'x',codeLanguages:{present:false,base:null,layers:[]}},inverse:{kind:'batch',intents:[]}};
void [incomplete,wrong];

import {reviewCodeLanguageStorage} from '../packages/document-core/src/model/language-ledger.js';
import type {ConversionLanguageStorageRead,CodeLanguageStoragePort} from '../packages/document-core/src/model/language-ledger.js';
declare const raw:ConversionLanguageStorageRead,storage:CodeLanguageStoragePort<ConversionLanguageStorageRead>;
reviewCodeLanguageStorage([raw],storage);
// @ts-expect-error Partial metadata review is not full language-ledger or conversion admission.
const admitted:LanguageFields=raw;
// @ts-expect-error Merged origins require an effective-language review callback.
reviewCodeLanguageStorage([raw],{nodes:()=>[]});
void admitted;
