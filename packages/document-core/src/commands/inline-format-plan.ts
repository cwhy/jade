// SPDX-License-Identifier: MPL-2.0
import { compactIdentities } from "../text/identity-spans.js";
import type { CompactedIdentities } from "../text/identity-spans.js";
import { marks } from "../text/marks.js";
import type { Mark, MarkType, SimpleMarkType } from "../text/marks.js";
import { propertyOf } from "../text/formatting-contributions.js";
import type { StoredMark } from "../types/formatting.js";
import type { CharacterId } from "../types/text.js";

export const inlineProperties = [
  "strong",
  "em",
  "underline",
  "strike",
  "highlight",
  "color",
  "link",
] as const;
export interface FormattingAtom {
  readonly id: CharacterId;
  readonly marks: readonly StoredMark[];
}
export type InlineFormatOptions =
  | {
      readonly property: SimpleMarkType | "resetColors" | "clearFormat";
      readonly value?: undefined;
    }
  | {
      readonly property: "color";
      readonly value: {
        readonly type: "color";
        readonly attrs: { readonly color: string };
      } | null;
    }
  | {
      readonly property: "highlight";
      readonly value: {
        readonly type: "highlight";
        readonly attrs: { readonly color: string };
      } | null;
    }
  | {
      readonly property: "link";
      readonly value: {
        readonly type: "link";
        readonly attrs: { readonly href: string };
      } | null;
    };
export interface FormatSummary {
  readonly ids: readonly CharacterId[];
  readonly enabled: boolean;
  readonly mixed: boolean;
  readonly empty: boolean;
  // Keep historical marks intact; normalized clipboard marks are only for comparison.
  readonly value: StoredMark | null;
}
export type InlineFormatCommand = CompactedIdentities<CharacterId> & {
  readonly kind: "format";
  readonly property: MarkType;
  readonly value: Mark | null;
};
export type InlineFormatIntent =
  | InlineFormatCommand
  | {
      readonly kind: "batch";
      readonly intents: readonly InlineFormatCommand[];
    };
export function summarizeFormat(
  atoms: readonly FormattingAtom[],
  property: MarkType,
): FormatSummary {
  if (!inlineProperties.includes(property))
    throw Error("Unsupported text format");
  const values = atoms.map(
    (a) => a.marks.find((m) => propertyOf(m) === property) ?? null,
  );
  const key = (v: StoredMark | null) =>
    JSON.stringify(v === null ? null : marks([v])[0]);
  const first = values[0] ?? null;
  const enabled = values.length > 0 && values.every((v) => v !== null);
  const firstKey = values.length ? key(first) : undefined;
  // Compare only until a difference, as before. Cache the first normalized value
  // and reuse the result instead of normalizing the same values in two scans.
  const mixed = values.some((v, index) => index > 0 && key(v) !== firstKey);
  return {
    ids: atoms.map((a) => a.id),
    enabled,
    mixed,
    empty: atoms.length === 0,
    value: !mixed ? first : null,
  };
}
export function prepareInlineFormat(
  atoms: readonly FormattingAtom[],
  { property, value }: InlineFormatOptions,
): InlineFormatIntent | null {
  const reset = property === "resetColors",
    clear = property === "clearFormat";
  const current = summarizeFormat(atoms, reset || clear ? "color" : property);
  if (current.empty) return null;
  const references = compactIdentities(current.ids, { unordered: true });
  if (reset || clear) {
    if (value !== undefined) throw Error("Clear formatting takes no value");
    const properties: readonly MarkType[] = reset
      ? ["color", "highlight"]
      : inlineProperties;
    return {
      kind: "batch",
      intents: properties.map((property) => ({
        kind: "format",
        ...references,
        property,
        value: null,
      })),
    };
  }
  let normalized: Mark | null;
  if (property === "highlight" || property === "color" || property === "link") {
    if (value === undefined) throw Error("Choose a formatting value or none");
    normalized = value === null ? null : (marks([value])[0] ?? null);
    if (normalized !== null && normalized.type !== property)
      throw Error("Formatting property mismatch");
  } else {
    if (value !== undefined) throw Error("Text style is a toggle");
    normalized = current.enabled ? null : { type: property };
  }
  return { kind: "format", ...references, property, value: normalized };
}
