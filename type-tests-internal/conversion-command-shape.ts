// SPDX-License-Identifier: MPL-2.0
import {assertTextConversionShape} from '../packages/document-core/src/model/conversion-command-shape.js';
import type {UnreviewedConversionShape,ConversionShapeState,ConversionLossWitness} from '../packages/document-core/src/model/conversion-command-shape.js';
import type {ConversionReviewSource} from '../packages/document-core/src/model/conversion-content.js';
import type {BlockId,CharacterId} from '../packages/document-core/src/types/text.js';
declare const state:ConversionShapeState,block:BlockId,fail:(message:string)=>never,review:ConversionReviewSource,witness:ConversionLossWitness;
let input:unknown;
assertTextConversionShape(state,input,fail);
// @ts-expect-error Shape checking alone does not certify the parent as an available document container.
const parent:BlockId=input.parent;
// @ts-expect-error Code conversion does not preserve Body boundary edges.
const edges:UnreviewedConversionShape={kind:'textConvert',parent:'doc',target:'code',windows:[{source:block,left:null,right:null}],edges:['seed:a']};
// @ts-expect-error Body conversion has no formatting-loss witness.
const loss:UnreviewedConversionShape={kind:'textConvert',parent:'doc',target:'paragraph',windows:[{source:block,left:null,right:null}],edges:[],loss:[]};
// @ts-expect-error Single and shared bases are mutually exclusive.
const bases:UnreviewedConversionShape={kind:'textConvert',parent:'doc',scope:'list',target:'code',windows:[{source:block,left:null,right:null}],edges:[],basis:'one',bases:['two']};
if (witness.ids) {
  // @ts-expect-error Raw witness strings are not certified current backing-character identities.
  const id:CharacterId=witness.ids[0];
  void id;
}
// @ts-expect-error A review witness stays unknown until compared with current content.
review.loss.map((entry:unknown)=>entry);
void [parent,edges,loss,bases];

import {reviewConversionIntent} from '../packages/document-core/src/model/conversion-command-shape.js';
import type {ConversionAdmissionPort} from '../packages/document-core/src/model/conversion-command-shape.js';
declare const semantic:ConversionAdmissionPort<ConversionShapeState>;
let raw:unknown;
reviewConversionIntent(state,raw,semantic);
// @ts-expect-error A semantic review does not certify the full persisted command or narrow unknown caller data.
const reviewed:UnreviewedConversionShape=raw;
const {owners: omittedOwners,...withoutOwners}=semantic;
// @ts-expect-error Ownership review cannot be omitted from the admission pipeline.
reviewConversionIntent(state,raw,withoutOwners);
const {languages: omittedLanguages,...withoutLanguages}=semantic;
// @ts-expect-error Language witnesses require their own review.
reviewConversionIntent(state,raw,withoutLanguages);
// @ts-expect-error Membership callbacks return checked identities, not arbitrary strings.
const untypedMembers:ConversionAdmissionPort<ConversionShapeState>={...semantic,members:()=>['raw-id']};
const readonlyMembers:ConversionAdmissionPort<ConversionShapeState>={...semantic,owners(_state,_input,members){
  // @ts-expect-error One reviewer cannot rewrite membership seen by later reviewers.
  members.push(block);
}};
void [reviewed,omittedOwners,omittedLanguages,untypedMembers,readonlyMembers];
