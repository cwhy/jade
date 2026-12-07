// SPDX-License-Identifier: MPL-2.0
import {effectiveLanguage} from '../packages/document-core/src/model/effective-language.js';
import type {LanguageOriginRecord,LanguageOwnerPort} from '../packages/document-core/src/model/effective-language.js';
import type {LanguageLedger} from '../packages/document-core/src/types/code-language.js';
declare const state:object,owner:LanguageOwnerPort<object,LanguageOriginRecord>,record:LanguageOriginRecord;
// @ts-expect-error A merged source set cannot be empty.
const empty:LanguageOriginRecord={languageOrigins:[]};
// @ts-expect-error A source reference must name its kind.
effectiveLanguage(state,{languageSource:{id:'source'}},owner);
const projected=effectiveLanguage(state,record,owner);
// @ts-expect-error A derived read default is not a persisted ownership ledger.
const stored:LanguageLedger|undefined=projected.codeLanguages;
void empty;void stored;

// @ts-expect-error A projection cannot mutate a shared original language record.
projected.language='sql';
