// SPDX-License-Identifier: MPL-2.0
// A birth outside a projected list owns placement, not the source's conversion.
import {baselinePlacements} from './container-layout.js';
import {rootItem,captureContainerSlot,validateContainerSlot,resolveContainerSlot} from './container-slot.js';
export {rootItem} from './container-slot.js';
import {resolveSourceEdge,validateSourceEdge} from './source-edge.js';
import {creationExtent} from './creation-extent.js';
import {conversionCodeRecord} from './text-conversion.js';
import {originScopes} from './conversion-origins.js';
const fail = message => {throw Error('Container boundary: '+message);};
export function captureContainerEdge(state,view,block,edge,side) {
  const visible=view.node(block),parent=view.parent(block);
  if(!visible?.codeConversion)fail('Choose a converted code source');
  const entry=conversionCodeRecord(state,visible.codeConversion,edge);
  const scope=originScopes(entry).find(id=>rootItem(state,id,edge));
  if(!scope || entry.parent!==parent.id)fail('Source has no outer list container');
  return {parent:parent.id,scope,conversion:entry.id,slot:captureContainerSlot(state,scope,edge)};
}
export function validateContainerEdge(state,intent) {
  const edge=intent.containerEdge;
  if(!edge || typeof edge!=='object' || Array.isArray(edge) || !['conversion,parent,scope','conversion,parent,scope,slot'].includes(Object.keys(edge).sort().join(',')) || ['parent','scope','conversion'].some(k=>typeof edge[k]!=='string') || !intent.sourceEdge)fail('Invalid container witness');
  if(edge.slot!==undefined)validateContainerSlot(state,edge.slot);
  // This is an independent insertion at a captured container position. Unlike
  // a language edit, it does not require the source to remain in that list.
  validateSourceEdge(state,intent.sourceEdge,intent.block);
  const entry=state.nodes[state.root].textConversions?.find(e=>e.id===edge.conversion&&e.target==='code');
  if(!entry?.windows.some(w=>w.source===intent.sourceEdge.source))fail('Missing original conversion source');
  const parent=state.nodes[edge.parent],scope=state.nodes[edge.scope];
  if(entry.parent!==edge.parent || !originScopes(entry).includes(edge.scope) || !parent?.live || !['doc','cell'].includes(parent.type) || !scope?.live || !parent.children.includes(edge.scope) || (!edge.slot && !rootItem(state,edge.scope,intent.sourceEdge.source)))fail('Original list container is unavailable');
  return edge.slot?edge:{...edge,slot:captureContainerSlot(state,edge.scope,intent.sourceEdge.source)};
}
// Existing creation lifecycle owns visibility and paragraph descendants. This
// reader only supplies their effective position, without mutating stored lists.
export function containerPlacements(state,parent) {
  const placements=[];
  for(const record of Object.values(state.creations)) {
    const edge=record.boundary?.containerEdge;
    if(!edge || edge.parent!==parent || !state.nodes[edge.scope]?.live || !state.nodes[parent]?.children.includes(edge.scope))continue;
    const target=resolveSourceEdge(state,record.boundary.sourceEdge,record.boundary.side),position=resolveContainerSlot(state,edge.scope,edge.slot,target,record.boundary.side);
    if(!position)continue;
    const roots=placementExtent(state,parent,creationExtent(state,record,Error).roots);
    if(roots.length)placements.push({scope:edge.scope,...position,roots,rank:record.acceptedAt,origin:{item:edge.slot?.item.id,target,side:record.boundary.side}});
  }
  for(const entry of baselinePlacements(state,parent)){
    const position=resolveContainerSlot(state,entry.scope,entry.slot,entry.target,entry.side);
    const roots=placementExtent(state,parent,entry.roots);
    if(position&&roots.length)placements.push({...entry,...position,roots,origin:{item:entry.slot?.item.id,target:entry.target,side:entry.side}});
  }
  // Several interruptions can collapse into the same stationary gap. Preserve
  // their source order and insertion bias rather than sorting by the new side.
  const leaves=new Map();
  const ordinal=origin=>{
    if(!leaves.has(origin.item)){
      const ids=[];const walk=id=>{const n=state.nodes[id];if(!n?.live)return;if(n.children)for(const child of n.children)walk(child);else ids.push(id);};walk(origin.item);leaves.set(origin.item,ids);
    }
    const index=leaves.get(origin.item).indexOf(origin.target);
    return index<0?null:index*2+(origin.side==='after'?1:0);
  };
  return placements.sort((a,b)=>{
    if(a.origin.item&&a.origin.item===b.origin.item){
      const x=ordinal(a.origin),y=ordinal(b.origin);if(x!==null&&y!==null&&x!==y)return x-y;
    }
    return a.origin.side===b.origin.side?(a.origin.side==='after'?-1:1)*(a.rank-b.rank):a.rank-b.rank;
  });
}
export function validateContainerRecord(state,record) {
  const edge=record.boundary?.containerEdge;
  if(edge===undefined)return;
  if(!edge || typeof edge!=='object' || Array.isArray(edge) || !['conversion,parent,scope','conversion,parent,scope,slot'].includes(Object.keys(edge).sort().join(',')) || ['parent','scope','conversion'].some(k=>typeof edge[k]!=='string') || !record.boundary.sourceEdge)fail('Invalid retained container witness');
  if(edge.slot!==undefined)validateContainerSlot(state,edge.slot);
  const entry=state.nodes[state.root].textConversions?.find(e=>e.id===edge.conversion);
  if(!entry || entry.target!=='code' || entry.parent!==edge.parent || !originScopes(entry).includes(edge.scope) || !entry.windows.some(w=>w.source===record.boundary.sourceEdge.source) || record.parent!==edge.parent || record.scope!==edge.parent || !['doc','cell'].includes(state.nodes[edge.parent]?.type) || !['ordered_list','bullet_list'].includes(state.nodes[edge.scope]?.type))fail('Invalid container ownership');
}

// Shared extent closure for historical births and copied baseline structure.
function placementExtent(state,parent,initial) {
  const owned=new Set(initial);
  let changed=true;
  while(changed){
    changed=false;
    const add=id=>{if(!owned.has(id)){owned.add(id);changed=true;}};
    for(const f of Object.values(state.listFamilies))
      if(f.kind==='prose'&&owned.has(f.source))for(const id of f.layout.blocks)add(id);
    for(const child of Object.values(state.creations)){
      if(child.parent!==parent||child.boundary?.containerEdge||!owned.has(child.boundary?.sourceEdge?.source||child.boundary?.anchor))continue;
      for(const id of creationExtent(state,child,Error).roots)add(id);
    }
  }
  return state.nodes[parent].children.filter(id=>owned.has(id)&&state.nodes[id]?.live);
}
