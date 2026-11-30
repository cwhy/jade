// SPDX-License-Identifier: MPL-2.0
// Portable v2 describes visible order plus explicit shared container identity.
// Import reconstructs one owning tree and baseline interruption placements.
import {captureContainerSlot} from '../model/container-slot.js';
const listType=t=>['ordered_list','bullet_list'].includes(t);
const containerTypes=new Set(['ordered_list','bullet_list','list_item']);
export function captureContinuations(view,root) {
  let needed=false;
  function detect(n){if(n.type==='list_item'&&view.node(n.sourceId).sourceContainer)needed=true;for(const c of n.children||[])detect(c);}
  detect(root);if(!needed)return false;
  const heads=new Map(),counters=new Map(),numberedItems=new Set();
  function walk(n){
    const logical=view.node(n.sourceId);
    if(containerTypes.has(n.type)){
      const owner=logical.sourceContainer||logical.sourceList||n.sourceId;
      if(heads.has(owner))n.continuationOf=heads.get(owner);
      else heads.set(owner,n.sourceId);
    }
    if(listType(n.type)){
      const markers=new Map(view.listMarkers(n.sourceId).map(m=>[m.id,m]));
      const scope=logical.sourceContainer||logical.sourceList||n.sourceId;
      let next=counters.get(scope)??n.attrs.order??1;
      for(const item of n.children){
        const marker=markers.get(item.sourceId),source=view.node(item.sourceId),owner=source.sourceContainer||item.sourceId;
        item.marker={base:marker.type};
        if(numberedItems.has(owner))continue;
        numberedItems.add(owner);
        if(marker.number!==undefined){
          if(marker.number!==next)item.children[0].start=marker.number;
          next=marker.number+1;
        }
      }
      counters.set(scope,next);
    }
    for(const c of n.children||[])walk(c);
  }
  walk(root);return true;
}
export function restoreContinuations(root,nodes,mapping) {
  const aliases=new Map(),seen=new Map(),parents=new Map();
  function inspect(value,parent){
    const id=mapping[value.sourceId];parents.set(id,parent);
    if(value.continuationOf!==undefined){
      const head=seen.get(value.continuationOf);
      if(!head||!(head.type===value.type||(listType(head.type)&&listType(value.type)))||!containerTypes.has(value.type)||head.continuationOf!==undefined)throw Error('Invalid continuation owner');
      aliases.set(id,mapping[head.sourceId]);
    }
    seen.set(value.sourceId,value);
    for(const c of value.children||[])inspect(c,id);
  }
  inspect(root,null);
  const canonical=id=>aliases.get(id)||id;
  for(const [tail,head] of aliases){
    if(canonical(parents.get(tail))!==canonical(parents.get(head)))throw Error('Continuation crosses its logical container');
  }
  function lastLeaf(id){const n=nodes[id];return n.children?.length?lastLeaf(n.children.at(-1)):id;}
  // Preserve outside siblings before reuniting the ownership tree.
  for(const parent of Object.values(nodes))if(['doc','cell'].includes(parent.type)){
    const interruptions=[];const previous=new Map();
    for(const [i,id] of parent.children.entries()){
      if(!['ordered_list','bullet_list'].includes(nodes[id].type))continue;
      const scope=canonical(id),prior=previous.get(scope);
      if(prior!==undefined){
        const roots=parent.children.slice(prior+1,i).map(canonical);
        if(roots.length)interruptions.push({scope,anchor:lastLeaf(parent.children[prior]),side:'after',roots});
      }
      previous.set(scope,i);
    }
    if(interruptions.length)parent.listInterruptions=interruptions;
  }
  const children=new Map(),included=new Map();
  for(const node of Object.values(nodes))if(node.children){
    const owner=canonical(node.id);
    if(!children.has(owner)){children.set(owner,[]);included.set(owner,new Set());}
    const collected=children.get(owner),known=included.get(owner);
    for(const id of node.children.map(canonical))if(!known.has(id)){known.add(id);collected.push(id);}
  }
  for(const [id,ids] of children)nodes[id].children=ids;
  for(const [tail] of aliases)delete nodes[tail];
  for(const parent of Object.values(nodes))for(const entry of parent.listInterruptions||[])entry.slot=captureContainerSlot({nodes},entry.scope,entry.anchor);
  for(const key of Object.keys(mapping))mapping[key]=canonical(mapping[key]);
}
// Comparison includes ownership equivalence, not incidental source identifiers.
export function portableSemantics(root) {
  const ids=new Map();let index=0;
  function walk(n){
    ids.set(n.sourceId,index++);
    const {sourceId,continuationOf,...rest}=n;
    return {...rest,...(continuationOf===undefined?{}:{continuationOf:ids.get(continuationOf)}),...(n.children?{children:n.children.map(walk)}:{})};
  }
  return walk(root);
}
