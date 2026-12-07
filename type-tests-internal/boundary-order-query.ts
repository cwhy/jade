// SPDX-License-Identifier: MPL-2.0
import {members,compareErasedBoundaries,erasureCuts} from '../packages/document-core/src/model/boundary-order-query.js';
import type {CutLink,BoundaryOrderRead} from '../packages/document-core/src/model/boundary-order-query.js';
declare const state:BoundaryOrderRead;
const positions=members(state,{head:null});
compareErasedBoundaries(state,'a','b');
// @ts-expect-error A chain link requires an explicit predecessor or null.
const missing:CutLink={ordinal:0,at:0};
// @ts-expect-error Readers cannot mutate retained chain membership.
state.cutLinks.push({ordinal:0,at:0,previous:null});
// @ts-expect-error A membership read does not expose mutable offset tuples.
if(positions[0])positions[0][1]=4;
void missing;

declare const registry: readonly string[];
const cuts = erasureCuts({...state, boundaryOrder: registry}, "erasure");
// @ts-expect-error Retained marker queries cannot mutate offsets.
if (cuts[0]) cuts[0][1] = 1;
// @ts-expect-error Retained marker queries cannot append identities.
cuts.push(["extra", 0]);
