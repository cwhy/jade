// SPDX-License-Identifier: MPL-2.0
import type { BlockId, ReplicaId } from "../packages/document-core/src/types/text.js";
import type { BoundaryNode, BoundaryParagraphActive, BoundaryParagraphHost, BoundaryTextInverse, BoundaryParagraphInverse } from "../packages/document-core/src/model/boundary-paragraph-state.js";
declare const block: BlockId, replica: ReplicaId, host: BoundaryParagraphHost<BoundaryTextInverse>, active: BoundaryParagraphActive;
// @ts-expect-error Birth order belongs to tables, not ordinary paragraphs.
const invalidNode: BoundaryNode = {id: block, type:"paragraph",live:true,beforeParagraphs:[block]};
// @ts-expect-error A boundary Undo must include its original shape and ownership stamp.
const missingWitness: BoundaryParagraphActive = {kind:"boundaryParagraphActive",block,parent:block,table:block,active:false};
// @ts-expect-error Node and text-replica identities cannot be interchanged.
host.remember("anchor", replica, 0);
// @ts-expect-error The boundary reducer cannot mutate unrelated text runs.
host.write("runs");
// @ts-expect-error A text-containing inverse must restore the paragraph after undoing text.
const wrongOrder: BoundaryParagraphInverse<BoundaryTextInverse> = {kind:"batch",intents:[active,{kind:"delete",ids:[]}]};
void [invalidNode,missingWitness,wrongOrder];
