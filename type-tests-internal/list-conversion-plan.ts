// SPDX-License-Identifier: MPL-2.0
import type {ListCodeConversion, CapturedListPart} from '../packages/document-core/src/model/list-conversion-plan.js';
import type {BlockId} from '../packages/document-core/src/types/text.js';
declare const parent:BlockId, scope:BlockId, part:CapturedListPart;
// @ts-expect-error Conversion requires a prose part.
const empty:ListCodeConversion = {kind:'listCodeConvert',parent,scope,parts:[],numbering:[]};
// @ts-expect-error A list-to-code part cannot target Body.
const wrong:CapturedListPart = {...part,target:'paragraph'};
// @ts-expect-error Partial selection is a presence flag, never false.
const flag:ListCodeConversion = {kind:'listCodeConvert',parent,scope,parts:[part],numbering:[],partial:false};
// @ts-expect-error Published source windows are readonly.
part.windows.push({source:parent,left:null,right:null});
void [empty,wrong,flag];
