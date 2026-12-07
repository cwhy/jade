// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "./text.js";
import type { Contribution } from "./contribution.js";
export const CODE_LANGUAGES = [
  "plaintext",
  "javascript",
  "typescript",
  "python",
  "sql",
  "json",
  "html",
  "css",
  "bash",
  "yaml",
  "markdown",
] as const;
export type CodeLanguage = (typeof CODE_LANGUAGES)[number];
interface CodeTarget {
  readonly block: BlockId;
  readonly conversion?: string;
}
export interface CodeLanguageCommand extends CodeTarget {
  readonly kind: "codeLanguage";
  readonly language: CodeLanguage;
}
export interface CodeLanguageAuto extends CodeTarget {
  readonly kind: "codeLanguageAuto";
  readonly language: CodeLanguage;
  readonly revision: number;
}
export interface CodeLanguageActive extends CodeTarget {
  readonly kind: "codeLanguageActive";
  readonly target: string;
  readonly active: boolean;
}
export type CodeLanguageIntent =
  | CodeLanguageCommand
  | CodeLanguageAuto
  | CodeLanguageActive;
export interface LanguageLayer extends Contribution {
  readonly language: CodeLanguage;
  readonly automatic?: true;
}
// Old/imported language strings remain valid base values. New choices are bounded.
export type LanguageLedger = {
  readonly layers: readonly LanguageLayer[];
} & (
  | { readonly present: true; readonly base: string }
  | { readonly present: false; readonly base: null }
);
// Read projections can derive an inherited default without persisting a ledger.
export interface LanguageReadFields {
  readonly language?: string;
  readonly codeLanguages?: Pick<LanguageLedger, "present" | "layers">;
}
export interface LanguageFields {
  readonly language?: string;
  readonly codeLanguages?: LanguageLedger;
}
export interface CodeLanguageView {
  readonly language: string;
  readonly explicit: boolean;
  readonly contribution: string | null;
}
