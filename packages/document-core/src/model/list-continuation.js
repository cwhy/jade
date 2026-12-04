// SPDX-License-Identifier: MPL-2.0
// Continuation grammar belongs to the logical item, not a displayed fragment
// or the operation that originally introduced its paragraphs.
import {treeParent} from './tree.js';
export function continuationItem(state, block, owner = treeParent(state,block)) {
  if(owner?.sourceContainer)owner=state.nodes[owner.sourceContainer];
  return owner?.type==='list_item' && owner.children.indexOf(block)>0
    ? owner : null;
}

export const logicalContainerId = node => node?.sourceContainer || node?.id;
