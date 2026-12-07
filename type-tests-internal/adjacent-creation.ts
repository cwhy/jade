// SPDX-License-Identifier: MPL-2.0
import type { AdjacentBirth, AdjacentCreationHost, InsertAdjacentCode } from "../packages/document-core/src/model/adjacent-creation-state.js";
import type { BlockId } from "../packages/document-core/src/types/text.js";
declare const birth:AdjacentBirth,host:AdjacentCreationHost,block:BlockId;
// @ts-expect-error A newly registered leaf has exactly one member.
const forest:AdjacentBirth={...birth,members:[block,block]};
// @ts-expect-error Initial text/source inverses are empty; later edits belong to reconciliation.
const populated:AdjacentBirth={...birth,contentInverse:{kind:"batch",intents:[{kind:"delete",ids:[]}]}};
// @ts-expect-error Birth registration cannot start with an inactive content projection.
const hidden:AdjacentBirth={...birth,contentApplied:false};
// @ts-expect-error Leaf insertion cannot replace the full creation registry.
host.write("creations");
// @ts-expect-error Code insertion owns its after placement; callers cannot request before.
const before:InsertAdjacentCode={kind:"insertCodeBlock",block,side:"before"};
void [forest,populated,hidden,before];
