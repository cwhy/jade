// SPDX-License-Identifier: MPL-2.0
// Baseline placements carry document structure, not historical operations.
// Copy remaps these to fresh nodes; later paragraph cuts retain their extent.
import {validateContainerSlot} from './container-slot.js';
import {resolveSourceEdge} from './source-edge.js';
export function baselinePlacements(state,parent) {
  return (state.nodes[parent]?.listInterruptions || []).flatMap(entry=>{
    if((!state.nodes[parent].children.includes(entry.scope)&&!entry.slot?.home)||!state.nodes[entry.scope]?.live)return [];
    const target=state.nodes[entry.anchor].text
      ?resolveSourceEdge(state,{source:entry.anchor,cut:null},entry.side):entry.anchor;
    return [{...entry,target,rank:0}];
  });
}
export function validateContainerLayouts(state) {
  for(const node of Object.values(state.nodes)){
    if(node.listInterruptions===undefined)continue;
    if(!['doc','cell'].includes(node.type)||!Array.isArray(node.listInterruptions))throw Error('Invalid logical list layout');
    const roots=new Set();
    for(const entry of node.listInterruptions){
      if(!entry||!['anchor,roots,scope,side','anchor,roots,scope,side,slot'].includes(Object.keys(entry).sort().join(','))||!['before','after'].includes(entry.side)||
        !['ordered_list','bullet_list'].includes(state.nodes[entry.scope]?.type)||
        !['paragraph','code','image'].includes(state.nodes[entry.anchor]?.type)||
        !Array.isArray(entry.roots)||!entry.roots.length)throw Error('Invalid list interruption');
      if(entry.slot!==undefined){validateContainerSlot(state,entry.slot);if(entry.slot.home&&entry.slot.home.parent!==node.id)throw Error('Invalid interruption home');}
      for(const id of entry.roots){
        if(typeof id!=='string'||!state.nodes[id]||id===entry.scope||id===entry.anchor||roots.has(id))throw Error('Invalid interruption roots');
        roots.add(id);
      }
    }
  }
}
