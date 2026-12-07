// SPDX-License-Identifier: MPL-2.0
import { codeLanguageState, chosenLanguage } from "./language-ledger.js";
import type { LanguageFields, LanguageLedger } from "../types/code-language.js";
import type { BlockId } from "../types/text.js";
import type { NonEmpty } from "../types/content.js";

export type LanguageSource =
  | { readonly kind: "block"; readonly id: BlockId }
  | { readonly kind: "conversion"; readonly id: string };
export interface LanguageOriginRecord extends LanguageFields {
  readonly languageOrigins?: NonEmpty<{
    readonly source: LanguageSource | null;
  }>;
}
export type LanguageOwnerPort<S, R extends LanguageOriginRecord> = (
  state: S,
  raw: R | { readonly languageSource: LanguageSource },
) => R;
// Derived defaults may have a base without persisted ownership. This read-only
// projection is deliberately not a LanguageLedger suitable for storage writes.
type DerivedLedger = Pick<LanguageLedger, "present" | "layers"> & {
  readonly base: string | null;
};
export type EffectiveLanguage<R extends LanguageOriginRecord> = Omit<
  R,
  "language" | "codeLanguages"
> & {
  readonly language?: string;
  readonly codeLanguages?: DerivedLedger;
};
export function effectiveLanguage<S, R extends LanguageOriginRecord>(
  state: S,
  raw: R | { readonly languageSource: LanguageSource },
  owner: LanguageOwnerPort<S, R>,
  seen?: ReadonlySet<R>,
): EffectiveLanguage<R> {
  // Copy the caller's ancestor set once, then unwind our own path after each
  // branch. Shared origins in sibling branches are not cycles.
  let path: Set<R> | undefined;
  function visit(
    input: R | { readonly languageSource: LanguageSource },
  ): EffectiveLanguage<R> {
    const node = owner(state, input);
    if (!node.languageOrigins) return node;
    const active = (path ??= new Set(seen));
    if (active.has(node)) throw Error("Cyclic merged language origins");
    active.add(node);
    try {
      const values = node.languageOrigins.map((origin) =>
        origin.source === null
          ? { language: "plaintext", explicit: false }
          : codeLanguageState({
              ...visit({ languageSource: origin.source }),
              type: "code",
            }),
      );
      const first = values[0];
      if (!first) throw Error("Invalid merged language origins");
      const common = values.every((value) => value.language === first.language);
      const language = common ? first.language : "plaintext",
        explicit = !common || values.some((value) => value.explicit),
        local = node.codeLanguages;
      return {
        ...node,
        ...(chosenLanguage(local)
          ? {}
          : { language: local?.present ? local.base : language }),
        codeLanguages: {
          ...(local || { layers: [] }),
          present: local?.present || explicit,
          base: local?.present ? local.base : language,
        },
      };
    } finally {
      active.delete(node);
    }
  }
  return visit(raw);
}
