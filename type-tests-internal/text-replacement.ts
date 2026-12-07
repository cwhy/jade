// SPDX-License-Identifier: MPL-2.0
import {validateTextReplacement} from '../packages/document-core/src/model/text-replacement-plan.js';
import type {TextReplacementReview,ReplacementWitness,PreparedTextReplacement,ReplacementInsert} from '../packages/document-core/src/model/text-replacement-state.js';
import type {BlockId} from '../packages/document-core/src/types/text.js';
import type {DeleteCharacters} from '../packages/document-core/src/types/text-commands.js';
declare const block:BlockId,insertion:ReplacementInsert,deletion:DeleteCharacters,input:unknown;
// @ts-expect-error Replace One certifies exactly one reviewed target.
const multiple:TextReplacementReview={kind:'textReplace',query:'a',replacement:'b',matchCase:false,scope:'one',targets:[{},{}]};
// @ts-expect-error Code witnesses retain the selected language, including absent-as-null.
const noLanguage:ReplacementWitness={block,type:'code',pieces:[],marks:[]};
// @ts-expect-error Prose witnesses do not contain code language metadata.
const proseLanguage:ReplacementWitness={block,type:'paragraph',language:'python',pieces:[],marks:[]};
// @ts-expect-error A prepared replacement must end with the single deletion claim.
const wrongOrder:PreparedTextReplacement={intent:{kind:'batch',intents:[deletion,insertion]},origins:[]};
validateTextReplacement(input);
// @ts-expect-error Envelope validation leaves each witness untrusted until fresh matching.
input.targets[0].block;
void [multiple,noLanguage,proseLanguage,wrongOrder];
