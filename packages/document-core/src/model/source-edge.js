// SPDX-License-Identifier: MPL-2.0
// Retained queries are checked; creation writes and command dispatch remain legacy.
import {validateSourceEdge} from "./source-edge-query.js";
export {captureSourceEdge, validateSourceEdge, resolveSourceEdge, sameSourceBoundary} from "./source-edge-query.js";
const fail = message => { throw Error("Source boundary: " + message); };
export function holdSourceEdge(state, edge, action, host) {
  const family=validateSourceEdge(state,edge);
  if(edge.cut===null) return null;
  return {active:true,inverse:host.execute({kind:'listHold',family:family.id,boundary:edge.cut},action+':source-edge')};
}
export function syncSourceEdgeHold(state, record, active, host) {
  const hold=record.boundaryHold;
  if(!hold || hold.active===active) return;
  const inverse=host.execute(hold.inverse,host.action+':source-edge:'+record.id);
  host.write('creations')[record.id]={...state.creations[record.id],boundaryHold:{active,inverse}};
}

export function validateSourceEdgeHold(state,record) {
  const edge=record.boundary?.sourceEdge,hold=record.boundaryHold;
  if(!edge) { if(hold) fail('hold has no source fence'); return; }
  const family=validateSourceEdge(state,edge,record.boundary.anchor);
  if(edge.cut===null) { if(hold) fail('exterior source needs no cut hold'); return; }
  const inverse=hold?.inverse,target=record.id+':source-edge';
  if(!hold || typeof hold.active!=='boolean' || inverse?.kind!=='listHoldActive' || inverse.family!==family.id || inverse.boundary!==edge.cut || inverse.target!==target || inverse.active!==!hold.active || family.cuts[edge.cut].holds?.find(h=>h.id===target)?.active!==hold.active) fail('inconsistent fence ownership');
}
