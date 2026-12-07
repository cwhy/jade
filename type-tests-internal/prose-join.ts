// SPDX-License-Identifier: MPL-2.0
import { planProseJoin } from '../packages/document-core/src/commands/prose-join-plan.js';
import type { ProseJoinPort } from '../packages/document-core/src/commands/prose-join-plan.js';
import type { DisplayJoin } from '../packages/document-core/src/types/display-join.js';
import type { TextSelection, CellSelection } from '../packages/document-core/src/types/selection.js';
import type { BlockId } from '../packages/document-core/src/types/text.js';
declare const state:{epoch:number},range:TextSelection,cells:CellSelection,port:ProseJoinPort<{epoch:number}>,block:BlockId;
// @ts-expect-error Row/column selections cannot be treated as a prose boundary.
planProseJoin(state,cells,'backward',port);
// @ts-expect-error Delete directions do not accept a block-movement direction.
planProseJoin(state,range,'up',port);
// @ts-expect-error The left edge cannot depend on an interior cut.
const wrongLeft:DisplayJoin['left']={scope:null,extent:{source:block,left:'cut',right:null}};
// @ts-expect-error Joining a displayed boundary is not an ownership activity toggle.
port.apply(state,{kind:'listJoinActive',boundary:'b',contribution:'a',active:false});
void wrongLeft;
