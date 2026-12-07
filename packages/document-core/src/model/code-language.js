// SPDX-License-Identifier: MPL-2.0
import {
  conversionCodeRecord,
  conversionLayout,
  languageOwner,
} from "./text-conversion.js";
import {planCodeLanguage,reviewLanguageChoice} from "./code-language-plan.js";
import {reviewCodeLanguageStorage} from "./language-ledger.js";
export {
  CODE_LANGUAGES,
  codeLanguageState,
  structuralLanguageShape,
} from "./language-ledger.js";
import { effectiveLanguage } from "./effective-language.js";
// Conversion ownership remains an explicit legacy read adapter.
export const effectiveLanguageRecord = (state, raw, seen) =>
  effectiveLanguage(state, raw, languageOwner, seen);
function resolveTarget(state, intent) {
  if (intent.conversion !== undefined) {
    const conversion = conversionCodeRecord(state, intent.conversion, intent.block);
    return {kind:"conversion", conversion:intent.conversion, parent:conversion.parent,
      record:languageOwner(state, conversion)};
  }
  const node = state.nodes[intent.block];
  if (!node?.live || node.type !== "code")
    throw Error("Code block is unavailable; restore it before editing");
  return {kind:"native", record:node};
}
export function validateCodeLanguage(state, intent) {
  const {record} = resolveTarget(state, intent);
  reviewLanguageChoice(intent.language);
  return record;
}
function writeLanguage(state, next, write) {
  if (next.kind === "textConvert") {
    const root = state.nodes[state.root];
    write("nodes")[root.id] = {
      ...root,
      textConversions: root.textConversions.map((e) =>
        e.id === next.id ? next : e,
      ),
    };
  } else write("nodes")[next.id] = next;
}

const languagePlanPort = {
  resolve:resolveTarget,
  layout:conversionLayout,
  blockLength:(state,id)=>state.replicas[state.nodes[id].text].length,
  nativeLength:(state,node)=>state.replicas[node.text]?.length,
  effective:effectiveLanguageRecord,
};
export function executeCodeLanguage(state, intent, action, {write,fail}) {
  const plan=planCodeLanguage(state,intent,action,{...languagePlanPort,fail});
  if(plan.kind === "write") writeLanguage(state,plan.record,write);
  return plan.inverse;
}
export function validateCodeLanguages(state) {
  reviewCodeLanguageStorage(state.nodes[state.root].textConversions || [], {
    nodes:()=>Object.values(state.nodes),
    effective:raw=>effectiveLanguageRecord(state,raw),
  });
}
