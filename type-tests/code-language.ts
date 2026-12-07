// SPDX-License-Identifier: MPL-2.0
import type {
  BlockId,
  CodeLanguageCommand,
  CodeLanguageAuto,
  CodeLanguageActive,
} from "@cwhy/jade-core/types";
declare const block: BlockId;
const choice: CodeLanguageCommand = {
  kind: "codeLanguage",
  block,
  language: "python",
};
const detected: CodeLanguageAuto = {
  kind: "codeLanguageAuto",
  block,
  language: "sql",
  revision: 12,
};
const inverse: CodeLanguageActive = {
  kind: "codeLanguageActive",
  block,
  conversion: "conversion-1",
  target: "author:1",
  active: false,
};
const unknownLanguage: CodeLanguageCommand = {
  ...choice,
  // @ts-expect-error New choices cannot introduce unsupported language names.
  language: "legacy-language",
};
// @ts-expect-error Detection must carry the document revision it inspected.
const staleDetection: CodeLanguageAuto = {
  kind: "codeLanguageAuto",
  block,
  language: "python",
};
// @ts-expect-error Undo names the owned contribution, not a new language.
const missingOwner: CodeLanguageActive = {
  kind: "codeLanguageActive",
  block,
  active: false,
};
void [choice, detected, inverse, unknownLanguage, staleDetection, missingOwner];
