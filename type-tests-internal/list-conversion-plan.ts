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
import type {ReviewedListPart,ReviewedListCode,ListExecutionPort} from '../packages/document-core/src/model/list-conversion-plan.js';
declare const reviewed:ReviewedListPart,execution:ListExecutionPort<unknown,string>;
// @ts-expect-error Execution receives a checked Code part, never a Body conversion.
execution.execute({...reviewed,target:'paragraph'},'action','group',undefined);
// @ts-expect-error Checked marker slots cannot be empty.
const emptyMarkers:ReviewedListCode={parts:[reviewed],numbering:[]};
// @ts-expect-error Unreviewed input cannot bypass the execution boundary.
execution.execute({kind:'textConvert',target:'code'},'action','group',undefined);
import {mapNonEmpty} from '../packages/document-core/src/collections/non-empty.js';
// @ts-expect-error Mapping cannot claim nonempty output from a possibly empty array.
mapNonEmpty([] as readonly number[],value=>value+1);
void emptyMarkers;
