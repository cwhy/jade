// SPDX-License-Identifier: MPL-2.0
import {applyTextClaim} from '../packages/document-core/src/model/text-claim-effects.js';
import type {TextClaimState,TextClaimPort,TextVisibilityMask} from '../packages/document-core/src/model/text-claim-effects.js';
import type {PhysicalTextRestore,TextClaimActivation} from '../packages/document-core/src/types/text-commands.js';
import type {CharacterId,Piece} from '../packages/document-core/src/types/text.js';
import type {StableGap} from '../packages/document-core/src/types/selection.js';
declare const state:TextClaimState,host:TextClaimPort<TextClaimState>,char:CharacterId,at:StableGap,pieces:readonly Piece[],mask:TextVisibilityMask;
applyTextClaim(state,{kind:'delete',ids:[]},'empty-claim',host);
// @ts-expect-error Runtime identities must be admitted before constructing a typed claim.
applyTextClaim(state,{kind:'delete',ids:['raw']},'claim',host);
// @ts-expect-error Activation requires explicit owned activity.
const activation:TextClaimActivation={kind:'textClaimActive',claim:'owner'};
// @ts-expect-error Ordinary text insertion is not a physical restoration inverse.
const restore:PhysicalTextRestore={kind:'insert',at,text:'hello'};
// @ts-expect-error Physical restoration requires its erasure and deletion owner together.
const incomplete:PhysicalTextRestore={kind:'insert',at,pieces,erasure:'mask'};
// @ts-expect-error Retained mask identities are readonly.
mask.ids.push(char);
// @ts-expect-error The writable mask table cannot receive a semantic claim record.
host.write('textMasks').bad={id:'claim',active:true,ids:[char]};
void [activation,restore,incomplete];
