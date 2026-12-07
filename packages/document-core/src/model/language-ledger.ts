// SPDX-License-Identifier: MPL-2.0
import { CODE_LANGUAGES } from "../types/code-language.js";
import type {
  CodeLanguage,
  CodeLanguageIntent,
  CodeLanguageActive,
  CodeLanguageView,
  LanguageFields,
  LanguageReadFields,
  LanguageLayer,
  LanguageLedger,
} from "../types/code-language.js";
export { CODE_LANGUAGES };
Object.freeze(CODE_LANGUAGES);
export function isCodeLanguage(value: unknown): value is CodeLanguage {
  return CODE_LANGUAGES.some((language) => language === value);
}
export const hasLanguage = (node: object): boolean =>
  Object.hasOwn(node, "language");
export const chosenLanguage = (
  ledger: Pick<LanguageLedger, "layers"> | undefined,
): LanguageLayer | undefined =>
  ledger?.layers.findLast((layer) => layer.active && !layer.automatic) ||
  ledger?.layers.findLast((layer) => layer.active);
export function codeLanguageState(
  node: (LanguageReadFields & { readonly type: string }) | null | undefined,
): CodeLanguageView {
  if (!node || node.type !== "code") throw Error("Choose a code block");
  const ledger = node.codeLanguages,
    active = chosenLanguage(ledger);
  return {
    language: active?.language ?? (node.language || "plaintext"),
    explicit:
      !!(active && !active.automatic) ||
      (ledger ? ledger.present : hasLanguage(node)),
    contribution: active?.id ?? null,
  };
}
export type ProjectedLanguage<N extends LanguageFields> = Omit<
  N,
  "language" | "codeLanguages"
> & {
  language?: string;
  codeLanguages: LanguageLedger;
};
export function projectLanguage<N extends LanguageFields>(
  node: N,
  ledger: LanguageLedger,
): ProjectedLanguage<N> {
  const next: ProjectedLanguage<N> = { ...node, codeLanguages: ledger };
  const active = chosenLanguage(ledger);
  if (active) next.language = active.language;
  else if (ledger.present) next.language = ledger.base;
  else delete next.language;
  return next;
}
export function changeLanguage(
  node: LanguageFields,
  intent: CodeLanguageIntent,
  action: string,
  fail: (message: string) => Error,
): LanguageLedger {
  const ledger: LanguageLedger =
    node.codeLanguages ||
    (hasLanguage(node)
      ? { present: true, base: originalLanguage(node), layers: [] }
      : { present: false, base: null, layers: [] });
  const adding = intent.kind !== "codeLanguageActive";
  if (
    adding
      ? ledger.layers.some((layer) => layer.id === action)
      : !ledger.layers.some((layer) => layer.id === intent.target)
  )
    throw fail("Code language contribution is unavailable or reused");
  // Language replay permits setting an existing layer to its current state.
  // The list ledger's stricter toggle rule is deliberately not shared here.
  const layers: LanguageLayer[] =
    intent.kind === "codeLanguageActive"
      ? ledger.layers.map((layer) =>
          layer.id === intent.target
            ? { ...layer, active: intent.active }
            : layer,
        )
      : [
          ...ledger.layers,
          {
            id: action,
            language: intent.language,
            active: true,
            ...(intent.kind === "codeLanguageAuto"
              ? { automatic: true as const }
              : {}),
          },
        ];
  return { ...ledger, layers };
}
export function languageInverse(
  intent: CodeLanguageIntent,
  action: string,
): CodeLanguageActive {
  return {
    kind: "codeLanguageActive",
    block: intent.block,
    ...(intent.conversion !== undefined
      ? { conversion: intent.conversion }
      : {}),
    target: intent.kind === "codeLanguageActive" ? intent.target : action,
    active: intent.kind === "codeLanguageActive" ? !intent.active : false,
  };
}
function originalLanguage(node: LanguageFields): string {
  if (node.language === undefined) throw Error("Invalid code language ledger");
  return node.language;
}
function fields(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : undefined;
}
// Persisted metadata remains an untrusted boundary; compile checks cannot replace it.
export function assertLanguageLedger(
  value: unknown,
): asserts value is LanguageLedger {
  const ledger = fields(value);
  if (
    !ledger ||
    Object.keys(ledger).some(
      (k) => !["present", "base", "layers"].includes(k),
    ) ||
    typeof ledger.present !== "boolean" ||
    !Array.isArray(ledger.layers) ||
    (ledger.present ? typeof ledger.base !== "string" : ledger.base !== null)
  )
    throw Error("Invalid code language ledger");
  const ids = new Set<string>();
  for (const raw of ledger.layers) {
    const layer = fields(raw);
    if (
      !layer ||
      Object.keys(layer).some(
        (k) => !["id", "language", "active", "automatic"].includes(k),
      ) ||
      typeof layer.id !== "string" ||
      !layer.id ||
      ids.has(layer.id) ||
      typeof layer.active !== "boolean" ||
      (Object.hasOwn(layer, "automatic") && layer.automatic !== true) ||
      !isCodeLanguage(layer.language)
    )
      throw Error("Invalid code language contribution");
    ids.add(layer.id);
  }
}
export interface LanguageProjectionRead {
  readonly type?: unknown;
  readonly language?: unknown;
  readonly codeLanguages?: unknown;
}
export function validateLanguageProjection(node: LanguageProjectionRead): void {
  if (node.codeLanguages === undefined) return;
  if (node.type !== "code") throw Error("Invalid code language ledger");
  assertLanguageLedger(node.codeLanguages);
  const ledger = node.codeLanguages,
    active = chosenLanguage(ledger);
  const expectedPresent = !!active || ledger.present;
  const expected =
    active?.language ?? (ledger.present ? ledger.base : undefined);
  if (hasLanguage(node) !== expectedPresent || node.language !== expected)
    throw Error("Code language projection mismatch");
}
export function structuralLanguageShape<N extends LanguageFields>(
  node: N,
): N | Omit<N, "codeLanguages"> {
  if (
    !node.codeLanguages ||
    node.codeLanguages.layers.some((layer) => layer.active)
  )
    return node;
  const { codeLanguages, ...shape } = node;
  return shape;
}

export interface ConversionLanguageStorageRead extends LanguageProjectionRead {
  readonly target?: unknown;
  readonly languageOrigins?: unknown;
  readonly languageSource?: unknown;
}
export interface CodeLanguageStoragePort<C> {
  nodes(): Iterable<LanguageProjectionRead>;
  effective(record: C): unknown;
}
// Ownership metadata and effective projections are checked without asserting
// the rest of a stored conversion, source reference or document node's grammar.
export function reviewCodeLanguageStorage<
  C extends ConversionLanguageStorageRead,
>(conversions: readonly C[], host: CodeLanguageStoragePort<C>): void {
  for (const raw of conversions) {
    if (raw.languageOrigins) host.effective(raw);
    const local =
      raw.codeLanguages !== undefined || Object.hasOwn(raw, "language");
    if (raw.languageSource && local)
      throw Error("Remembered code language must have one owner");
    if (local && raw.target !== "code")
      throw Error("Language metadata requires a code conversion");
  }
  for (const node of host.nodes()) validateLanguageProjection(node);
  for (const raw of conversions)
    validateLanguageProjection({ ...raw, type: "code" });
}
