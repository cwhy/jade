// SPDX-License-Identifier: MPL-2.0
import {validateConversionNumbering,retainedNumbering,captureConversionNumbering} from '../packages/document-core/src/model/conversion-numbering.js';
import type {ConversionNumberingState,ConversionMarkerSlot} from '../packages/document-core/src/model/conversion-numbering.js';
import type {BlockId,ReplicaId} from '../packages/document-core/src/types/text.js';
import type {SourceWindow} from '../packages/document-core/src/types/retained.js';
declare const state:ConversionNumberingState,scope:BlockId,replica:ReplicaId,members:ReadonlySet<BlockId>,owners:ReadonlyMap<BlockId,BlockId>,windows:readonly SourceWindow[];
let raw:unknown;
// @ts-expect-error Retained filtering requires admitted numbering slots.
retainedNumbering(state,raw,members,owners);
validateConversionNumbering(state,scope,raw,windows);
retainedNumbering(state,raw,members,owners);
// @ts-expect-error A numbering slot belongs to an item, not a replica.
const invalid:ConversionMarkerSlot={item:replica,block:scope,extent:{source:scope,left:null,right:null},type:'ordered_list',start:null};
// @ts-expect-error Captured numbering is readonly retained data.
raw[0].extent.left='forged';
// The capture callback retains the concrete state capability it actually needs.
captureConversionNumbering(state,scope,[],(s,block)=>{void s.listFamilies;return{source:block,left:null,right:null};});
// @ts-expect-error A marker type cannot be an arbitrary node kind.
const kind:ConversionMarkerSlot['type']='code';
void [invalid,kind];
