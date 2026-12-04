// SPDX-License-Identifier: MPL-2.0
import {creationExtent} from './creation-extent.js';
// Shared extent closure for historical births and copied baseline structure.
export function placementExtent(state,parent,initial) {
  const owned=new Set(initial);
  let changed=true;
  while(changed){
    changed=false;
    const add=id=>{if(!owned.has(id)){owned.add(id);changed=true;}};
    for(const f of Object.values(state.listFamilies||{}))
      if(f.kind==='prose'&&owned.has(f.source))for(const id of f.layout.blocks)add(id);
    for(const child of Object.values(state.creations||{})){
      if(child.parent!==parent||child.boundary?.containerEdge||!owned.has(child.boundary?.sourceEdge?.source||child.boundary?.anchor))continue;
      for(const id of creationExtent(state,child,Error).roots)add(id);
    }
  }
  return state.nodes[parent].children.filter(id=>owned.has(id)&&state.nodes[id]?.live);
}
