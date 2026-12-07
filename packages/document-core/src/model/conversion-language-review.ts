// SPDX-License-Identifier: MPL-2.0
import { originScopes } from "./conversion-origin-plan.js";
import type { ConversionOrigin } from "./conversion-origin-plan.js";
import type { ConversionSource } from "./conversion-content.js";
import type { ConversionBasisRead } from "./conversion-bases.js";
import type { NonEmpty } from "../types/content.js";
import { isNonEmpty } from "../collections/non-empty.js";
import type { BlockId } from "../types/text.js";

// Parent/source origins have been admitted; remembered-language fields have not.
export interface ConversionLanguageInput
  extends ConversionSource, ConversionBasisRead {
  readonly kind: "textConvert";
  readonly target: "code" | "paragraph";
  readonly origins?: readonly ConversionOrigin[] | null | undefined;
  readonly languageSource?: unknown;
  readonly languageOrigins?: unknown;
}
export interface PendingLanguageSection {
  readonly kind: "textConvert";
  readonly parent: BlockId;
  readonly target: "code";
  readonly windows: NonEmpty<unknown>;
  readonly edges: readonly [];
  readonly scope?: string;
  readonly origins?: readonly ConversionOrigin[];
  readonly basis?: string;
  readonly bases?: readonly string[];
}
export interface ConversionLanguagePort<S> {
  matchesOwner(
    state: S,
    input: ConversionLanguageInput | { readonly languageSource: unknown },
    ids: readonly BlockId[],
    subset: boolean,
  ): boolean;
  subsetOrigins(
    origins: readonly ConversionOrigin[],
    windows: NonEmpty<unknown>,
  ): readonly ConversionOrigin[];
  bases(
    state: S,
  ): readonly {
    readonly id: string;
    readonly scope?: string | null | undefined;
  }[];
  // Must run full recursive conversion admission before returning membership.
  admitMembers(state: S, section: PendingLanguageSection): readonly BlockId[];
  fail(message: string): never;
}
function keys(
  value: unknown,
  allowed: readonly string[],
): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).every((key) => allowed.includes(key))
  );
}
export function validateConversionLanguages<S>(
  state: S,
  input: ConversionLanguageInput,
  ids: readonly BlockId[],
  host: ConversionLanguagePort<S>,
): void {
  if (input.languageSource !== undefined) {
    if (input.target !== "code") host.fail("Only code may remember a language");
    if (!host.matchesOwner(state, input, ids, false))
      host.fail("Remembered language source changed scope");
  }
  if (input.languageOrigins === undefined) return;
  if (
    input.target !== "code" ||
    input.languageSource ||
    !Array.isArray(input.languageOrigins) ||
    !input.languageOrigins.length
  )
    host.fail("Invalid merged language origins");
  const origins: readonly unknown[] = input.languageOrigins,
    covered: BlockId[] = [];
  let baseScopes: Map<string, string | null | undefined> | undefined;
  for (const origin of origins) {
    if (
      !keys(origin, ["windows", "source"]) ||
      !Array.isArray(origin.windows) ||
      !origin.windows.length ||
      !Object.hasOwn(origin, "source")
    )
      host.fail("Invalid language origin");
    const windows: readonly unknown[] = origin.windows;
    if (!isNonEmpty(windows)) host.fail("Invalid language origin");
    const selectedOrigins = input.origins
      ? host.subsetOrigins(input.origins, windows)
      : undefined;
    let bases = input.bases;
    if (selectedOrigins && bases) {
      const scopes = new Set(originScopes({ origins: selectedOrigins }));
      if (!baseScopes) {
        baseScopes = new Map();
        for (const entry of host.bases(state))
          if (!baseScopes.has(entry.id)) baseScopes.set(entry.id, entry.scope);
      }
      const scopeByBase = baseScopes;
      bases = bases.filter((id) => {
        const scope = scopeByBase.get(id);
        return scope !== undefined && scope !== null && scopes.has(scope);
      });
      if (!bases.length) bases = undefined;
    }
    const section: PendingLanguageSection = {
      kind: "textConvert",
      parent: input.parent,
      target: "code",
      windows,
      edges: [],
      ...(input.scope ? { scope: input.scope } : {}),
      ...(selectedOrigins ? { origins: selectedOrigins } : {}),
      ...(input.basis ? { basis: input.basis } : {}),
      ...(bases ? { bases } : {}),
    };
    const members = host.admitMembers(state, section);
    if (
      origin.source !== null &&
      !host.matchesOwner(
        state,
        { languageSource: origin.source },
        members,
        true,
      )
    )
      host.fail("Merged language origin left its source");
    covered.push(...members);
  }
  if (covered.length !== ids.length || covered.some((id, i) => id !== ids[i]))
    host.fail("Merged language origins do not cover selected text exactly");
}
