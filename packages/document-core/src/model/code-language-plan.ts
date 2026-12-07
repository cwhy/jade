// SPDX-License-Identifier: MPL-2.0
import {
  isCodeLanguage,
  codeLanguageState,
  changeLanguage,
  projectLanguage,
  languageInverse,
} from "./language-ledger.js";
import type { ProjectedLanguage } from "./language-ledger.js";
import type {
  LanguageFields,
  LanguageReadFields,
  CodeLanguageIntent,
  CodeLanguageActive,
} from "../types/code-language.js";
import type { BlockId } from "../types/text.js";
import type { DisplayGroup } from "../types/read-view.js";

export type CodeLanguageTarget<R> =
  | { readonly kind: "native"; readonly record: R }
  | {
      readonly kind: "conversion";
      readonly record: R;
      readonly parent: BlockId;
      readonly conversion: string;
    };
export type CodeLanguagePlan<R extends LanguageFields> =
  | {
      readonly kind: "unchanged";
      readonly inverse: {
        readonly kind: "batch";
        readonly intents: readonly [];
      };
    }
  | {
      readonly kind: "write";
      readonly record: ProjectedLanguage<R>;
      readonly inverse: CodeLanguageActive;
    };
export interface CodeLanguagePlanPort<S, R extends LanguageFields> {
  resolve(state: S, intent: CodeLanguageIntent): CodeLanguageTarget<R>;
  layout(
    state: S,
    parent: BlockId,
  ): readonly Pick<DisplayGroup, "conversion" | "id" | "blocks">[];
  blockLength(state: S, block: BlockId): number;
  nativeLength(state: S, record: R): number | undefined;
  effective(state: S, record: R): LanguageReadFields;
  fail(message: string): Error;
}
export function reviewLanguageChoice(language: unknown): void {
  if (!isCodeLanguage(language)) throw Error("Unsupported code language");
}
// A stale detected language is a no-op, never a write with an empty inverse.
// The resolver retains both the displayed conversion and its actual owner.
export function planCodeLanguage<
  S extends { readonly revision: number },
  R extends LanguageFields,
>(
  state: S,
  intent: CodeLanguageIntent,
  action: string,
  host: CodeLanguagePlanPort<S, R>,
): CodeLanguagePlan<R> {
  const target = host.resolve(state, intent),
    node = target.record;
  if (intent.kind !== "codeLanguageActive")
    reviewLanguageChoice(intent.language);
  const group =
    target.kind === "conversion"
      ? host
          .layout(state, target.parent)
          .find(
            (g) => g.conversion === target.conversion && g.id === intent.block,
          )
      : undefined;
  const size =
    target.kind === "conversion"
      ? group
        ? group.blocks.reduce((n, id) => n + host.blockLength(state, id), 0) +
          group.blocks.length -
          1
        : Infinity
      : host.nativeLength(state, node);
  if (
    intent.kind === "codeLanguageAuto" &&
    (state.revision !== intent.revision ||
      codeLanguageState({ ...host.effective(state, node), type: "code" })
        .explicit ||
      size !== 0)
  )
    return { kind: "unchanged", inverse: { kind: "batch", intents: [] } };
  return {
    kind: "write",
    record: projectLanguage(
      node,
      changeLanguage(node, intent, action, host.fail),
    ),
    inverse: languageInverse(intent, action),
  };
}
