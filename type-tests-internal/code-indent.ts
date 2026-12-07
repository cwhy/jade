// SPDX-License-Identifier: MPL-2.0
import type { CodeIndentBatch, CodeIndentPort, CodeIndentPlan } from "../packages/document-core/src/commands/code-indent-plan.js";
import type { PlainTextInsert, DeleteCharacters } from "../packages/document-core/src/types/text-commands.js";
import type { StableGap } from "../packages/document-core/src/types/selection.js";
import type { DisplayToken } from "../packages/document-core/src/types/read-view.js";
declare const gap:StableGap, token:DisplayToken, port:CodeIndentPort<{epoch:number}, PlainTextInsert>, plan:CodeIndentPlan<{epoch:number},PlainTextInsert>;
// @ts-expect-error A batch represents actual edits, never an empty no-op.
const empty:CodeIndentBatch={kind:"batch",intents:[]};
// @ts-expect-error Plain insertion cannot carry prose formatting into code or a title.
const rich:PlainTextInsert={kind:"insert",at:gap,text:"  ",marks:["strong"]};
// @ts-expect-error A selected structural separator is not a deletable character.
const separator:DeleteCharacters={kind:"delete",ids:[token.id]};
// @ts-expect-error Literal insertion returns a caret, not an unrelated selection-only result.
port.insertLiteral = () => ({intent:null,state:{epoch:1},selection:{}});
if(plan.selection) {
  const kind:"batch" = plan.intent.kind;
  void kind;
  plan.selection.anchor;
  plan.after;
}
void [empty,rich,separator];
