// SPDX-License-Identifier: MPL-2.0
import { validateFieldCreate, executeFieldCreate, fieldEntries } from "../packages/document-core/src/model/text-fields.js";
import type { FieldState, CreateTextField, FieldCreateHost } from "../packages/document-core/src/model/text-fields-state.js";
import type { BlockId, ReplicaId } from "../packages/document-core/src/types/text.js";
declare const state:FieldState,host:FieldCreateHost,block:BlockId,replica:ReplicaId,input:unknown;
// @ts-expect-error Initial field content is text, not a number.
const wrong:CreateTextField={kind:"textFieldCreate",name:"title",text:42};
// @ts-expect-error Field initialization cannot apply rich-text marks.
host.execute({kind:"insert",at:host.gap(block),text:"title",marks:["strong"]},"action");
// @ts-expect-error Replica creation distinguishes the new text identity from its owner block.
host.replica(block,replica);
validateFieldCreate(state,input);
input.text.toUpperCase();
// @ts-expect-error Payload admission does not certify the dispatch command kind.
executeFieldCreate(state,input,"action",host);
// @ts-expect-error Field entries are readonly observations.
fieldEntries(state).push(["title",block]);
void wrong;
