// SPDX-License-Identifier: MPL-2.0
import type {ReplacementReviewOptions,ReplacementReviewResult} from '../packages/document-core/src/commands/text-replacement-review.js';
import type {BlockId,CharacterId} from '../packages/document-core/src/types/text.js';
declare const block:BlockId,first:CharacterId;
// @ts-expect-error Replace One requires a stable match identity.
const missing:ReplacementReviewOptions={query:'a',replacement:'b',scope:'one'};
// @ts-expect-error Replace All has no single-target selector.
const extra:ReplacementReviewOptions={query:'a',replacement:'b',scope:'all',target:{block,first}};
// @ts-expect-error Block and first-character identities cannot be swapped.
const swapped:ReplacementReviewOptions={query:'a',replacement:'b',scope:'one',target:{block:first,first:block}};
// @ts-expect-error A non-null review has at least one preview entry.
const empty:ReplacementReviewResult={intent:{kind:'textReplace',query:'a',replacement:'b',scope:'all',matchCase:false,targets:[{}]},changed:0,preview:[]};
void [missing,extra,swapped,empty];
