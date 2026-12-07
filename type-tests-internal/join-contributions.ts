// SPDX-License-Identifier: MPL-2.0
import type { JoinContribution, JoinCommand, JoinActive, JoinContributionHost } from "../packages/document-core/src/model/join-contribution-state.js";
import type { BlockId } from "../packages/document-core/src/types/text.js";
declare const block:BlockId, host:JoinContributionHost;
// @ts-expect-error Prose ownership must retain the original container identity.
const noParent:JoinContribution={id:'join',right:block,creator:null,mode:'prose',contributions:{}};
// @ts-expect-error Implicit list grammar cannot carry a prose-only parent.
const listParent:JoinContribution={id:'join',right:block,creator:null,parent:block,contributions:{}};
// @ts-expect-error A join target includes a retained creator or explicit seed origin.
const noCreator:JoinCommand={kind:'proseJoin',target:{id:'join',right:block}};
// @ts-expect-error Activity belongs to a particular author's contribution.
const noOwner:JoinActive={kind:'listJoinActive',boundary:'join',active:false};
// @ts-expect-error Join ownership mutation cannot rewrite the projection ledger.
host.write('joinProjection');
void [noParent,listParent,noCreator,noOwner];
