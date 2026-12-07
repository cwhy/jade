// SPDX-License-Identifier: MPL-2.0
import { isNonEmpty } from "../collections/non-empty.js";
import type { NonEmpty } from "../types/content.js";
import { characterAddress } from "./identity.js";
import type { BackingRuns, Piece } from "../types/text.js";
type PieceBuilder = { -readonly [K in keyof Piece]: Piece[K] };
// Lossless references to immutable backing characters. Ordered consumers keep
// their order; set-valued consumers may sort before compacting.
export type CompactedIdentities<I extends string = string> =
  | { ids: readonly I[]; idSpans?: never }
  | { idSpans: NonEmpty<Piece>; ids?: never };
export function compactIdentities<I extends string>(
  ids: readonly I[],
  { unordered = false } = {},
): CompactedIdentities<I> {
  if (ids.length < 16) return { ids };
  const parsed = [];
  for (const id of ids) {
    const address = characterAddress(id);
    if (!address) return { ids };
    const { run, from } = address;
    parsed.push({ run, from });
  }
  if (unordered)
    parsed.sort((a, b) =>
      a.run === b.run ? a.from - b.from : a.run < b.run ? -1 : 1,
    );
  const idSpans: PieceBuilder[] = [];
  for (const { run, from } of parsed) {
    const last = idSpans.at(-1);
    if (last?.run === run && last.from + last.length === from) last.length++;
    else idSpans.push({ run, from, length: 1 });
  }
  return isNonEmpty(idSpans) &&
    JSON.stringify(idSpans).length < JSON.stringify(ids).length
    ? { idSpans }
    : { ids };
}
export function validateIdentitySpans(
  state: { readonly runs: BackingRuns },
  spans: unknown,
  { unique = false } = {},
): asserts spans is NonEmpty<Piece> {
  if (!Array.isArray(spans) || !spans.length)
    throw Error("Invalid stored identity spans");
  const candidates: unknown[] = spans;
  for (const raw of candidates) {
    const p = spanCandidate(raw);
    const run = typeof p.run === "string" ? state.runs[p.run] : undefined;
    if (
      !raw ||
      Object.keys(p).sort().join(",") !== "from,length,run" ||
      typeof p.from !== "number" ||
      !Number.isSafeInteger(p.from) ||
      p.from < 0 ||
      typeof p.length !== "number" ||
      !Number.isSafeInteger(p.length) ||
      p.length < 1 ||
      !run ||
      p.from + p.length > run.chars.length
    )
      throw Error("Invalid stored identity span");
  }
  if (unique) {
    // Every entry has passed the structural/backing-run checks above.
    const sorted = [...(spans as Piece[])].sort(
      (a, b) => a.run.localeCompare(b.run) || a.from - b.from,
    );
    let previous: Piece | undefined;
    for (const current of sorted) {
      if (
        previous &&
        previous.run === current.run &&
        previous.from + previous.length > current.from
      )
        throw Error("Repeated formatting identities");
      previous = current;
    }
  }
}
function spanCandidate(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}
