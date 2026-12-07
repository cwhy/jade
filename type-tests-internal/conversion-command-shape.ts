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
