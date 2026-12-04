// SPDX-License-Identifier: MPL-2.0
// The outer gap belongs to independent Body content even if its entire source
// list moves. Only adjacent identities/tokens are retained, never a tree copy.
import {treeParent} from './tree.js';
import {placementExtent} from './container-extent.js';
const witness=(state,id)=>id?{id,placement:state.nodes[id].placement??null}:null;
export function captureContainerHome(state,scope){
  const parent=treeParent(state,scope);
  if(!parent||!['doc','cell'].includes(parent.type))throw Error('Container boundary: unavailable outer home');
  const initial=[...(parent.listInterruptions||[]).flatMap(e=>e.roots),...Object.values(state.creations||{}).filter(r=>r.parent===parent.id&&r.boundary?.containerEdge).map(r=>r.root)];
  const independent=new Set(placementExtent(state,parent.id,initial));
  const siblings=parent.children.filter(id=>!independent.has(id)),index=siblings.indexOf(scope);
  return {parent:parent.id,placement:state.nodes[scope].placement??null,previous:witness(state,siblings[index-1]),next:witness(state,siblings[index+1])};
}
export function validateContainerHome(state,home){
  if(!home||Object.keys(home).sort().join(',')!=='next,parent,placement,previous'||!['doc','cell'].includes(state.nodes[home.parent]?.type)||!(home.placement===null||typeof home.placement==='string'))throw Error('Container boundary: invalid outer home');
  for(const ref of [home.previous,home.next])if(ref!==null){
    if(!ref||Object.keys(ref).sort().join(',')!=='id,placement'||typeof ref.id!=='string'||!state.nodes[ref.id]||ref.id===home.parent||!(ref.placement===null||typeof ref.placement==='string'))throw Error('Container boundary: invalid outer neighbor');
  }
  if(home.previous&&home.previous.id===home.next?.id)throw Error('Container boundary: duplicate outer neighbor');
}
export function resolveContainerHome(state,scope,home){
  if(!home)return null;
  const parent=state.nodes[home.parent];
  if(parent.children.includes(scope)&&(state.nodes[scope].placement??null)===home.placement)return null;
  const unchanged=ref=>ref&&state.nodes[ref.id]?.live&&parent.children.includes(ref.id)&&(state.nodes[ref.id].placement??null)===ref.placement;
  if(unchanged(home.next))return {target:home.next.id,side:'before'};
  if(unchanged(home.previous))return {target:home.previous.id,side:'after'};
  return {gap:home.previous?'end':'start'};
}
export function projectContainerHomes(rawChildren,placements){
  const outer=placements.filter(p=>p.outer);
  if(!outer.length)return rawChildren;
  const owned=new Set(outer.flatMap(p=>p.roots)),before=new Map(),after=new Map(),start=[],end=[];
  for(const p of outer){
    if(p.outer.gap){(p.outer.gap==='start'?start:end).push(...p.roots);continue;}
    const map=p.outer.side==='before'?before:after;
    if(!map.has(p.outer.target))map.set(p.outer.target,[]);
    map.get(p.outer.target).push(...p.roots);
  }
  const result=[...start];
  for(const id of rawChildren)if(!owned.has(id))result.push(...(before.get(id)||[]),id,...(after.get(id)||[]));
  result.push(...end);return result;
}
