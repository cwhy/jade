// SPDX-License-Identifier: MPL-2.0
import {validateContainerHome} from "./container-home.js";
import {placementExtent} from "./container-extent.js";
import * as query from "./container-placement-query.js";
export {rootItem, resolveContainerSlot} from "./container-placement-query.js";
export const captureContainerSlot=(state,scope,source)=>query.captureContainerSlot(state,scope,source,placementExtent);
export function validateContainerSlot(state,slot) {
  if(!slot||Array.isArray(slot)||!['item,next,previous','home,item,next,previous'].includes(Object.keys(slot).sort().join(','))||!slot.item)throw Error('Container boundary: invalid stationary slot');
  if(slot.home!==undefined)validateContainerHome(state,slot.home);
  const ids=new Set();
  for(const ref of [slot.item,slot.previous,slot.next])if(ref!==null){
    if(!ref||Array.isArray(ref)||Object.keys(ref).sort().join(',')!=='id,placement'||typeof ref.id!=='string'||state.nodes[ref.id]?.type!=='list_item'||!(ref.placement===null||typeof ref.placement==='string')||ids.has(ref.id))throw Error('Container boundary: invalid stationary item');
    ids.add(ref.id);
  }
}
