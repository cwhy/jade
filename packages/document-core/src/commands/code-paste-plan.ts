// SPDX-License-Identifier: MPL-2.0
import { codeLanguageState } from "../model/language-ledger.js";
import { CODE_LANGUAGES } from "../types/code-language.js";
import type { CodeLanguage, CodeLanguageAuto } from "../types/code-language.js";
import { literalFragment } from "../fragment.js";
import type { Fragment } from "../fragment.js";
import type { TextSelection } from "../types/selection.js";
import type { LogicalDocumentView } from "../types/read-view.js";

export interface CodePasteOptions {
  readonly language?: CodeLanguage;
  // Local marks are forwarded unchanged to the legacy replacement adapter.
  // Clipboard normalization is a separate boundary; do not claim its vocabulary.
  readonly inheritedMarks?: readonly unknown[];
}
export interface LiteralPasteOptions {
  readonly plainText: true;
  readonly strict: true;
  readonly inheritedMarks: readonly unknown[];
}
export interface CodePasteBatch<I extends { readonly kind: string }> {
  readonly kind: "batch";
  readonly intents: readonly [CodeLanguageAuto, I];
}
interface Replacement<S, I extends { readonly kind: string }> {
  readonly state: S;
  readonly intent: I | null;
}
export interface CodePastePort<
  S,
  I extends { readonly kind: string },
  P extends Replacement<S, I>,
> {
  readonly action: string;
  view(state: S): Pick<LogicalDocumentView, "node" | "length">;
  replace(
    state: S,
    range: TextSelection,
    fragment: Fragment,
    action: string,
    options: LiteralPasteOptions,
  ): P;
  apply(state: S, intent: CodePasteBatch<I>): S;
}
export type CodePastePlan<
  S,
  I extends { readonly kind: string },
  P extends Replacement<S, I>,
> =
  | P
  | (Omit<P, "intent" | "state"> & {
      readonly intent: CodePasteBatch<I>;
      readonly state: S;
    });

// Only empty code without an explicit language is eligible for classification.
// Language and text share one owned action; replacement-specific result metadata
// is preserved without declaring the entire replacement command model here.
export function planCodePaste<
  S extends { readonly revision: number },
  I extends { readonly kind: string },
  P extends Replacement<S, I>,
>(
  state: S,
  range: TextSelection,
  value: unknown,
  port: CodePastePort<S, I, P>,
  { language = "plaintext", inheritedMarks = [] }: CodePasteOptions = {},
): CodePastePlan<S, I, P> {
  if (
    range.kind ||
    range.slices.length !== 1 ||
    range.slices[0].type !== "code"
  )
    throw Error("Choose a code text range");
  if (!CODE_LANGUAGES.includes(language))
    throw Error("Unsupported detected code language");
  const view = port.view(state),
    block = range.slices[0].block,
    node = view.node(block),
    fragment = literalFragment(value),
    options: LiteralPasteOptions = {
      plainText: true,
      strict: true,
      inheritedMarks,
    };
  if (!value || codeLanguageState(node).explicit || view.length(block))
    return port.replace(state, range, fragment, port.action, options);
  const replacement = port.replace(
    state,
    range,
    fragment,
    `${port.action}:part:1`,
    options,
  );
  if (!replacement.intent) return replacement;
  const intent: CodePasteBatch<I> = {
    kind: "batch",
    intents: [
      {
        kind: "codeLanguageAuto",
        block,
        language,
        revision: state.revision,
        ...(node?.codeConversion ? { conversion: node.codeConversion } : {}),
      },
      replacement.intent,
    ],
  };
  return { ...replacement, intent, state: port.apply(state, intent) };
}
