// SPDX-License-Identifier: MPL-2.0
import type { CodePasteBatch, CodePasteOptions, LiteralPasteOptions, CodePastePort } from "../packages/document-core/src/commands/code-paste-plan.js";
import type { PlainTextInsert } from "../packages/document-core/src/types/text-commands.js";
import type { CaretCommandPlan } from "../packages/document-core/src/types/table-commands.js";
import type { CodeLanguageAuto } from "../packages/document-core/src/types/code-language.js";
import type { StableGap, TextSelection } from "../packages/document-core/src/types/selection.js";
declare const insertion:PlainTextInsert,language:CodeLanguageAuto,gap:StableGap, range:TextSelection;
// @ts-expect-error Detected language is from the supported bounded vocabulary.
const unknownLanguage:CodePasteOptions={language:'made-up'};
// @ts-expect-error Automatic language must precede the owned text replacement.
const wrongOrder:CodePasteBatch<PlainTextInsert>={kind:'batch',intents:[insertion,language]};
// @ts-expect-error Code paste always requests literal replacement with strict revalidation.
const nonliteral:LiteralPasteOptions={plainText:false,strict:true,inheritedMarks:[]};
// @ts-expect-error No-op replacement cannot be the second half of an automatic-language batch.
const noText:CodePasteBatch<PlainTextInsert>={kind:'batch',intents:[language,null]};
declare const port:CodePastePort<{revision:number},PlainTextInsert,CaretCommandPlan<{revision:number},PlainTextInsert|null>>;
const plan=port.replace({revision:1},range,{version:1,blocks:[]},'action',{plainText:true,strict:true,inheritedMarks:[]});
const retainedGap:StableGap=plan.after;
void [unknownLanguage,wrongOrder,nonliteral,noText,retainedGap,gap];
