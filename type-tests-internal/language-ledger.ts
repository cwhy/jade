// SPDX-License-Identifier: MPL-2.0
import type {
  LanguageLedger,
  LanguageLayer,
} from "../packages/document-core/src/types/code-language.js";
import { projectLanguage } from "../packages/document-core/src/model/language-ledger.js";
const imported: LanguageLedger = {
  present: true,
  base: "legacy-language",
  layers: [],
};
const absent: LanguageLedger = { present: false, base: null, layers: [] };
// @ts-expect-error An absent base cannot retain a language value.
const inconsistent: LanguageLedger = {
  present: false,
  base: "python",
  layers: [],
};
// @ts-expect-error A present base cannot be null.
const missing: LanguageLedger = { present: true, base: null, layers: [] };
const falseAutomatic: LanguageLayer = {
  id: "a",
  language: "python",
  active: true,
  // @ts-expect-error Automatic contribution is true or absent, never false.
  automatic: false,
};
const invalidLayer: LanguageLayer = {
  id: "a",
  // @ts-expect-error A layer's language is restricted even when a base is imported.
  language: "legacy-language",
  active: true,
};
const projected = projectLanguage(
  { id: "code", type: "code", language: "python" as const },
  imported,
);
// @ts-expect-error Projection may replace a literal language with another string or absence.
const narrow: "python" = projected.language;
void [
  imported,
  absent,
  inconsistent,
  missing,
  falseAutomatic,
  invalidLayer,
  narrow,
];
