// SPDX-License-Identifier: MPL-2.0
import {resolveLanguageOwner} from '../packages/document-core/src/model/language-owner.js';
import type {LanguageOwnerRecord,LanguageOwnerReadPort} from '../packages/document-core/src/model/language-owner.js';
declare const raw:LanguageOwnerRecord,host:LanguageOwnerReadPort<object,LanguageOwnerRecord>;
// @ts-expect-error Stored references have not passed admission yet.
const unchecked=raw.languageSource.kind;
// @ts-expect-error A resolver must return a record capability, not a fabricated scalar.
resolveLanguageOwner({},raw,{...host,conversion:()=>12});
// @ts-expect-error Failure must stop resolution; returning would admit an invalid reference.
resolveLanguageOwner({},raw,{...host,fail:()=>{}});
void unchecked;
