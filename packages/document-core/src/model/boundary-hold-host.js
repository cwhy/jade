// SPDX-License-Identifier: MPL-2.0
// The complete creation schema and generic command dispatcher remain legacy.
// The checked reducer can only execute hold commands and patch hold metadata.
export const boundaryHoldHost=(state,host)=>({
  action:host.action,
  execute:(intent,action)=>host.execute(intent,action),
  updateCreation:(id,patch)=>{host.write('creations')[id]={...state.creations[id],...patch};},
});
