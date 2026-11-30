// SPDX-License-Identifier: MPL-2.0
// A paragraph's exterior is a retained source fence, not whichever physical
// leaf currently renders its end. New cuts inside that fence do not move it.
const fail = message => { throw Error('Source boundary: ' + message); };
const familyFor = (state, source) => Object.values(state.listFamilies).find(f => f.kind !== 'flow' && f.source === source);
const containing = (state, block) => Object.values(state.listFamilies).find(f => f.kind !== 'flow' && (f.source === block || Object.values(f.cuts).some(c => c.block === block)));
const cutsOf = f => f.order.filter(id => id !== 'home' && f.cuts[id].active);
export function captureSourceEdge(state, block, side) {
  const family = containing(state, block);
  if (!family) return {source:block, cut:null};
  const cuts = cutsOf(family), blocks = [family.source,...cuts.map(id=>family.cuts[id].block)], index=blocks.indexOf(block);
  if(index < 0) fail('selected text partition is unavailable');
  return {source:family.source,cut:(side === 'after' ? cuts[index] : cuts[index-1]) ?? null};
}
export function validateSourceEdge(state, edge, block) {
  if (!edge || typeof edge !== 'object' || Array.isArray(edge) || Object.keys(edge).some(k=>!['source','cut'].includes(k)) || typeof edge.source !== 'string' || !(edge.cut===null || typeof edge.cut==='string')) fail('invalid retained fence');
  if (!state.nodes[edge.source]?.text) fail('unknown text source');
  const family=familyFor(state,edge.source);
  if(edge.cut!==null && (edge.cut==='home' || !family?.cuts[edge.cut])) fail('unknown retained cut');
  if(block !== undefined && block!==edge.source && !Object.values(family?.cuts||{}).some(c=>c.block===block)) fail('target belongs to another source');
  return family;
}
export function resolveSourceEdge(state, edge, side) {
  const family=validateSourceEdge(state,edge);
  if(!family) return edge.source;
  const cuts=cutsOf(family), blocks=[family.source,...cuts.map(id=>family.cuts[id].block)];
  if(edge.cut===null) return side==='after' ? blocks.at(-1) : blocks[0];
  const index=cuts.indexOf(edge.cut);
  if(index<0) fail('retained cut is inactive');
  return blocks[index+(side==='before'?1:0)];
}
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

export function sameSourceBoundary(a,b) {
  if(a.side!==b.side) return false;
  return a.sourceEdge && b.sourceEdge
    ? a.sourceEdge.source===b.sourceEdge.source && a.sourceEdge.cut===b.sourceEdge.cut
    : a.anchor===b.anchor;
}
export function validateSourceEdgeHold(state,record) {
  const edge=record.boundary?.sourceEdge,hold=record.boundaryHold;
  if(!edge) { if(hold) fail('hold has no source fence'); return; }
  const family=validateSourceEdge(state,edge,record.boundary.anchor);
  if(edge.cut===null) { if(hold) fail('exterior source needs no cut hold'); return; }
  const inverse=hold?.inverse,target=record.id+':source-edge';
  if(!hold || typeof hold.active!=='boolean' || inverse?.kind!=='listHoldActive' || inverse.family!==family.id || inverse.boundary!==edge.cut || inverse.target!==target || inverse.active!==!hold.active || family.cuts[edge.cut].holds?.find(h=>h.id===target)?.active!==hold.active) fail('inconsistent fence ownership');
}
