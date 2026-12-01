// SPDX-License-Identifier: MPL-2.0
// A birth outside a projected list owns placement, not the source's conversion.
import {captureDisplaySlot,validateDisplaySlot,resolveDisplaySlot} from './display-slot.js';
import {placementExtent} from './container-extent.js';
import {resolveContainerHome,captureContainerHome} from './container-home.js';
import {baselinePlacements} from './container-layout.js';
import {rootItem,captureContainerSlot,validateContainerSlot,resolveContainerSlot} from './container-slot.js';
export {rootItem} from './container-slot.js';
import {resolveSourceEdge,validateSourceEdge} from './source-edge.js';
import {creationExtent} from './creation-extent.js';
import {conversionCodeRecord} from './text-conversion.js';
import {originScopes} from './conversion-origins.js';
const fail = message => {throw Error('Container boundary: '+message);};
// A conversion retains its original record, while a new independent birth can
// capture the moved item's new list slot. Validate the captured owned item, not
// equality with the conversion's historical list ID. The slot remains stationary
// if the item later moves or that movement is undone.
function ownsContainerSlot(state,entry,edge,source) {
  if(originScopes(entry).includes(edge.scope))return true;
  if(!edge.slot?.home || edge.slot.home.parent!==entry.parent)return false;
  const records=state.nodes[state.root].textConversions||[];
  const roots=entry.bases?entry.bases.map(id=>records.find(e=>e.id===id)):entry.basis?[records.find(e=>e.id===entry.basis)]:[entry];
  return roots.some(root=>root?.windows.some(w=>w.source===source) && records.some(e=>e.listGroup===root.listGroup && e.numbering?.some(slot=>slot.item===edge.slot.item.id)));
}
export function captureContainerEdge(state,view,block,edge,side) {
  const visible=view.node(block),parent=view.parent(block);
  if(!visible?.codeConversion)fail('Choose a converted code source');
  const entry=conversionCodeRecord(state,visible.codeConversion,edge);
  const scope=originScopes(entry).find(id=>rootItem(state,id,edge));
  if(!scope || entry.parent!==parent.id)fail('Source has no outer list container');
  const display=captureDisplaySlot(state,view,block,side);
  return {parent:parent.id,scope,conversion:entry.id,slot:captureContainerSlot(state,scope,edge),...(display?{display}:{})};
}
export function validateContainerEdge(state,intent) {
  const edge=intent.containerEdge;
  if(!edge || typeof edge!=='object' || Array.isArray(edge) || !['conversion,parent,scope','conversion,parent,scope,slot','conversion,display,parent,scope,slot'].includes(Object.keys(edge).sort().join(',')) || ['parent','scope','conversion'].some(k=>typeof edge[k]!=='string') || !intent.sourceEdge)fail('Invalid container witness');
  if(edge.display!==undefined)validateDisplaySlot(state,edge.display,edge.parent);
  if(edge.slot!==undefined){validateContainerSlot(state,edge.slot);if(edge.slot.home&&edge.slot.home.parent!==edge.parent)fail('Wrong outer container');}
  // This is an independent insertion at a captured container position. Unlike
  // a language edit, it does not require the source to remain in that list.
  validateSourceEdge(state,intent.sourceEdge,intent.block);
  const entry=state.nodes[state.root].textConversions?.find(e=>e.id===edge.conversion&&e.target==='code');
  if(!entry?.windows.some(w=>w.source===intent.sourceEdge.source))fail('Missing original conversion source');
  const parent=state.nodes[edge.parent],scope=state.nodes[edge.scope];
  if(entry.parent!==edge.parent || !ownsContainerSlot(state,entry,edge,intent.sourceEdge.source) || !parent?.live || !['doc','cell'].includes(parent.type) || !scope?.live || (!parent.children.includes(edge.scope) && !edge.slot?.home) || (edge.slot?.home && edge.slot.home.parent!==edge.parent) || (!edge.slot && !rootItem(state,edge.scope,intent.sourceEdge.source)))fail('Original list container is unavailable');
  return edge.slot?{...edge,slot:{...edge.slot,...(!edge.slot.home&&parent.children.includes(edge.scope)?{home:captureContainerHome(state,edge.scope)}:{})}}:{...edge,slot:captureContainerSlot(state,edge.scope,intent.sourceEdge.source)};
}
// Existing creation lifecycle owns visibility and paragraph descendants. This
// reader only supplies their effective position, without mutating stored lists.
export function containerPlacements(state,parent) {
  const placements=[];
  for(const record of Object.values(state.creations)) {
    const edge=record.boundary?.containerEdge;
    if(!edge || edge.parent!==parent || !state.nodes[edge.scope]?.live || (!state.nodes[parent]?.children.includes(edge.scope)&&!edge.slot?.home))continue;
    const roots=placementExtent(state,parent,creationExtent(state,record,Error).roots);
    if(!roots.length)continue;
    const target=resolveSourceEdge(state,record.boundary.sourceEdge,record.boundary.side);
    let position=resolveContainerSlot(state,edge.scope,edge.slot,target,record.boundary.side);
    const display=edge.display&&position?.item===edge.slot.item.id&&position.target===target ? resolveDisplaySlot(state,edge.display) : null;
    if(display){const item=display.target&&rootItem(state,edge.scope,display.target);if(item)position={item,...display};else if(display.gap)position=display;}
    if(!position)continue;
    placements.push({scope:edge.scope,...position,display,observed:display?edge.display:null,outer:resolveContainerHome(state,edge.scope,edge.slot?.home),roots,rank:record.acceptedAt,origin:{item:edge.slot?.item.id,target,side:record.boundary.side}});
  }
  for(const entry of baselinePlacements(state,parent)){
    const position=resolveContainerSlot(state,entry.scope,entry.slot,entry.target,entry.side);
    const roots=placementExtent(state,parent,entry.roots);
    if(position&&roots.length)placements.push({...entry,...position,outer:resolveContainerHome(state,entry.scope,entry.slot?.home),roots,origin:{item:entry.slot?.item.id,target:entry.target,side:entry.side}});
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
  if(!edge || typeof edge!=='object' || Array.isArray(edge) || !['conversion,parent,scope','conversion,parent,scope,slot','conversion,display,parent,scope,slot'].includes(Object.keys(edge).sort().join(',')) || ['parent','scope','conversion'].some(k=>typeof edge[k]!=='string') || !record.boundary.sourceEdge)fail('Invalid retained container witness');
  if(edge.display!==undefined)validateDisplaySlot(state,edge.display,edge.parent);
  if(edge.slot!==undefined){validateContainerSlot(state,edge.slot);if(edge.slot.home&&edge.slot.home.parent!==edge.parent)fail('Wrong outer container');}
  const entry=state.nodes[state.root].textConversions?.find(e=>e.id===edge.conversion);
  if(!entry || entry.target!=='code' || entry.parent!==edge.parent || !ownsContainerSlot(state,entry,edge,record.boundary.sourceEdge.source) || !entry.windows.some(w=>w.source===record.boundary.sourceEdge.source) || record.parent!==edge.parent || record.scope!==edge.parent || !['doc','cell'].includes(state.nodes[edge.parent]?.type) || !['ordered_list','bullet_list'].includes(state.nodes[edge.scope]?.type))fail('Invalid container ownership');
}
