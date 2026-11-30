// SPDX-License-Identifier: MPL-2.0
// Pure display fragments. Text/media retain their stored identities. Only
// containers spanning an independently inserted paragraph need virtual shells.
import {listMarkers} from './list-marker.js';
function leafIds(state,id){const n=state.nodes[id];return n.text||n.type==='image'?[id]:(n.children||[]).flatMap(child=>leafIds(state,child));}
export function fragmentItem(state,item,selected){
 const allowed=new Set(selected),nodes={};
 function visit(id){
  const source=state.nodes[id];
  if(source.text||source.type==='image')return allowed.has(id)?id:null;
  const children=(source.children||[]).map(visit).filter(Boolean);
  if(!children.length)return null;
  if(children.length===source.children.length&&children.every((child,i)=>child===source.children[i]))return id;
  const ownLeaves=leafIds(state,id),first=ownLeaves.find(leaf=>allowed.has(leaf));
  let key='view:list-fragment:'+JSON.stringify([id,first]);while(state.nodes[key])key+=':';
  const node={...source,id:key,children,sourceContainer:id};
  if(source.type==='list_item')node.continuation=first!==ownLeaves[0];
  if(['ordered_list','bullet_list'].includes(source.type)){
   const markers=new Map(listMarkers(state,id).map(m=>[m.id,m]));
   node.sourceList=id;node.markers=children.map(child=>({...markers.get(nodes[child]?.sourceContainer||child),id:child,...(nodes[child]?.continuation?{continuation:true}:{})}));
   if(node.type==='ordered_list')node.order=node.markers[0].number;
  }
  nodes[key]=Object.freeze(node);return key;
 }
 const id=visit(item);return {id,nodes,continuation:!!nodes[id]?.continuation};
}
