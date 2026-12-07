// SPDX-License-Identifier: MPL-2.0
import type {DisplaySlot, DisplayPlacementState, DisplayReference} from "../packages/document-core/src/model/display-placement-state.js";
import type {SourceWindow} from "../packages/document-core/src/types/retained.js";
import type {BlockId,ReplicaId} from "../packages/document-core/src/types/text.js";
import {validateDisplaySlot,resolveDisplaySlot} from "../packages/document-core/src/model/display-placement-query.js";
declare const ref:DisplayReference,state:DisplayPlacementState,block:BlockId,replica:ReplicaId;
// @ts-expect-error The preferred neighbor must exist.
const missing:DisplaySlot={after:"move",preferred:"previous",previous:null,next:ref};
// @ts-expect-error An image's absent source fence is null, not false.
const falsy:DisplayReference={node:block,edge:false,move:null,placement:null};
// @ts-expect-error Source windows identify blocks, not text replicas.
const wrong:SourceWindow={source:replica,left:null,right:null};
let input:unknown;
// @ts-expect-error Unknown observed gaps must pass admission first.
resolveDisplaySlot(state,input);
validateDisplaySlot(state,input,block);
resolveDisplaySlot(state,input);
void [missing,falsy,wrong];
