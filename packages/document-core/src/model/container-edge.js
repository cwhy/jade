// SPDX-License-Identifier: MPL-2.0
// A birth outside a projected list owns placement, not the source's conversion.
import {baselinePlacements} from './container-layout.js';
import {treeParent} from './tree.js';
import {resolveSourceEdge} from './source-edge.js';
import {creationExtent} from './creation-extent.js';
import {conversionCodeRecord} from './text-conversion.js';
import {originScopes} from './conversion-origins.js';
const fail = message => {throw Error('Container boundary: '+message);};
export function rootItem(state,scope,block) {
  let node=state.nodes[block],parent;
  while(node && (parent=treeParent(state,node.id))) {
    if(parent.id===scope)return node.type==='list_item'?node.id:null;
    node=parent;
  }
  return null;
}
export function captureContainerEdge(state,view,block,edge,side) {
  const visible=view.node(block),parent=view.parent(block);
  if(!visible?.codeConversion)fail('Choose a converted code source');
  const entry=conversionCodeRecord(state,visible.codeConversion,edge);
  const scope=originScopes(entry).find(id=>rootItem(state,id,edge));
  if(!scope || entry.parent!==parent.id)fail('Source has no outer list container');
  return {parent:parent.id,scope,conversion:entry.id};
}
export function validateContainerEdge(state,intent) {
  const edge=intent.containerEdge;
  if(!edge || typeof edge!=='object' || Array.isArray(edge) || Object.keys(edge).sort().join(',')!=='conversion,parent,scope' || Object.values(edge).some(v=>typeof v!=='string') || !intent.sourceEdge)fail('Invalid container witness');
  const entry=conversionCodeRecord(state,edge.conversion,intent.block);
  const parent=state.nodes[edge.parent],scope=state.nodes[edge.scope];
  if(entry.parent!==edge.parent || !originScopes(entry).includes(edge.scope) || !parent?.live || !['doc','cell'].includes(parent.type) || !scope?.live || !parent.children.includes(edge.scope) || !rootItem(state,edge.scope,intent.sourceEdge.source))fail('Original list container is unavailable');
  return edge;
}
// Existing creation lifecycle owns visibility and paragraph descendants. This
// reader only supplies their effective position, without mutating stored lists.
export function containerPlacements(state,parent) {
  const placements=[];
  for(const record of Object.values(state.creations)) {
    const edge=record.boundary?.containerEdge;
    if(!edge || edge.parent!==parent || !state.nodes[edge.scope]?.live || !state.nodes[parent]?.children.includes(edge.scope))continue;
    const target=resolveSourceEdge(state,record.boundary.sourceEdge,record.boundary.side),item=rootItem(state,edge.scope,target);
    if(!item)continue;
    const roots=placementExtent(state,parent,creationExtent(state,record,Error).roots);
    if(roots.length)placements.push({scope:edge.scope,target,item,side:record.boundary.side,roots,rank:record.acceptedAt});
  }
  for(const entry of baselinePlacements(state,parent)){
    const item=rootItem(state,entry.scope,entry.target);
    const roots=placementExtent(state,parent,entry.roots);
    if(item&&roots.length)placements.push({...entry,item,roots});
  }
  return placements.sort((a,b)=>a.side===b.side?(a.side==='after'?-1:1)*(a.rank-b.rank):a.rank-b.rank);
}
export function validateContainerRecord(state,record) {
  const edge=record.boundary?.containerEdge;
  if(edge===undefined)return;
  if(!edge || typeof edge!=='object' || Array.isArray(edge) || Object.keys(edge).sort().join(',')!=='conversion,parent,scope' || Object.values(edge).some(v=>typeof v!=='string') || !record.boundary.sourceEdge)fail('Invalid retained container witness');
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
