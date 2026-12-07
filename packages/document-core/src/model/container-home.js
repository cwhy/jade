// SPDX-License-Identifier: MPL-2.0
// Stationary placement queries are checked; retained-record admission stays legacy.
import {placementExtent} from "./container-extent.js";
import * as query from "./container-placement-query.js";
export {resolveContainerHome, projectContainerHomes} from "./container-placement-query.js";
export const captureContainerHome=(state,scope)=>query.captureContainerHome(state,scope,placementExtent);
export function validateContainerHome(state,home){
  if(!home||Object.keys(home).sort().join(',')!=='next,parent,placement,previous'||!['doc','cell'].includes(state.nodes[home.parent]?.type)||!(home.placement===null||typeof home.placement==='string'))throw Error('Container boundary: invalid outer home');
  for(const ref of [home.previous,home.next])if(ref!==null){
    if(!ref||Object.keys(ref).sort().join(',')!=='id,placement'||typeof ref.id!=='string'||!state.nodes[ref.id]||ref.id===home.parent||!(ref.placement===null||typeof ref.placement==='string'))throw Error('Container boundary: invalid outer neighbor');
  }
  if(home.previous&&home.previous.id===home.next?.id)throw Error('Container boundary: duplicate outer neighbor');
}
