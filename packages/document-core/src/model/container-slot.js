// SPDX-License-Identifier: MPL-2.0
// An outside paragraph owns a gap in the list, not the item's future location.
// Placement tokens distinguish an explicit move from an ordinary text split.
import {captureContainerHome,validateContainerHome} from './container-home.js';
import {treeParent} from './tree.js';
export function rootItem(state,scope,block) {
  let node=state.nodes[block],parent;
  while(node && (parent=treeParent(state,node.id))) {
    if(parent.id===scope)return node.type==='list_item'?node.id:null;
    node=parent;
  }
  return null;
}
const witness=(state,id)=>id?{id,placement:state.nodes[id].placement??null}:null;
export function captureContainerSlot(state,scope,source) {
  const item=rootItem(state,scope,source),siblings=state.nodes[scope].children,index=siblings.indexOf(item);
  if(index<0)throw Error('Container boundary: missing original item');
  return {home:captureContainerHome(state,scope),item:witness(state,item),previous:witness(state,siblings[index-1]),next:witness(state,siblings[index+1])};
}
export function validateContainerSlot(state,slot) {
  if(!slot||Array.isArray(slot)||!['item,next,previous','home,item,next,previous'].includes(Object.keys(slot).sort().join(','))||!slot.item)throw Error('Container boundary: invalid stationary slot');
  if(slot.home!==undefined)validateContainerHome(state,slot.home);
  const ids=new Set();
  for(const ref of [slot.item,slot.previous,slot.next])if(ref!==null){
    if(!ref||Array.isArray(ref)||Object.keys(ref).sort().join(',')!=='id,placement'||typeof ref.id!=='string'||state.nodes[ref.id]?.type!=='list_item'||!(ref.placement===null||typeof ref.placement==='string')||ids.has(ref.id))throw Error('Container boundary: invalid stationary item');
    ids.add(ref.id);
  }
}
function leaf(state,id,side){const n=state.nodes[id],children=n.children?.filter(c=>state.nodes[c]?.live);return children?.length?leaf(state,side==='before'?children[0]:children.at(-1),side):id;}
export function resolveContainerSlot(state,scope,slot,target,side) {
  const item=rootItem(state,scope,target);
  if(!slot)return item?{item,target,side}:null; // Older records have no historical gap witness.
  const unchanged=ref=>ref&&state.nodes[ref.id]?.live&&state.nodes[scope].children.includes(ref.id)&&(state.nodes[ref.id].placement??null)===ref.placement;
  if(unchanged(slot.item)&&item)return {item,target,side};
  // Prefer the original right boundary; a removed/moved neighbor does not drag
  // independent content with it. Undo restores the token and the interior edge.
  if(unchanged(slot.next))return {item:slot.next.id,target:leaf(state,slot.next.id,'before'),side:'before'};
  if(unchanged(slot.previous))return {item:slot.previous.id,target:leaf(state,slot.previous.id,'after'),side:'after'};
  return {gap:slot.previous?'end':'start',side};
}
