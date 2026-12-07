// SPDX-License-Identifier: MPL-2.0
import { CASE_FOLD } from "./case-fold.js";
const segmenter = new Intl.Segmenter("und", { granularity: "grapheme" });
export const fold = (value: string): string =>
  [...value].map((c) => CASE_FOLD[c] ?? c).join("");
export function validateQuery(query: unknown): asserts query is string {
  if (typeof query !== "string") throw Error("Enter text to find.");
  if (/[\r\n\u2028\u2029]/.test(query))
    throw Error("Use a single line of text to find.");
}
export interface PreparedLiteral {
  readonly haystack: string;
  // Folded UTF-16 offsets map only complete grapheme edges to document code points.
  readonly boundaries: ReadonlyMap<number, number>;
}
export interface LiteralMatch {
  readonly from: number;
  readonly to: number;
}
export interface LiteralOptions {
  readonly matchCase?: boolean;
}

// Browser cooperation and synchronous admission consume the same generators.
// A yielded checkpoint is void; only completion contains the prepared/result data.
export function* prepareLiteral(
  value: string,
  matchCase = false,
): Generator<void, PreparedLiteral, unknown> {
  const boundaries = new Map([[0, 0]]),
    parts: string[] = [];
  let length = 0,
    points = 0,
    tick = 0;
  for (const { segment } of segmenter.segment(value)) {
    const part = matchCase ? segment : fold(segment);
    parts.push(part);
    length += part.length;
    points += [...segment].length;
    boundaries.set(length, points);
    if (++tick % 256 === 0) yield;
  }
  return { haystack: parts.join(""), boundaries };
}
export function* scanLiteral(
  source: PreparedLiteral,
  needle: string,
): Generator<void, LiteralMatch[], unknown> {
  const { haystack, boundaries } = source,
    matches: LiteralMatch[] = [];
  let at = 0,
    tick = 0;
  if (!needle) return matches;
  while (at <= haystack.length) {
    const from = haystack.indexOf(needle, at);
    if (from < 0) break;
    const to = from + needle.length,
      start = boundaries.get(from),
      end = boundaries.get(to);
    if (start !== undefined && end !== undefined) {
      matches.push({ from: start, to: end });
      at = to;
    } else at = from + 1;
    if (++tick % 256 === 0) yield;
  }
  return matches;
}
export function drain<Y, R>(iterator: Iterator<Y, R>): R {
  let step;
  do {
    step = iterator.next();
  } while (!step.done);
  return step.value;
}
export async function drainAsync<Y, R>(
  iterator: Iterator<Y, R>,
  pause: () => void | Promise<void>,
): Promise<R> {
  let step;
  while (!(step = iterator.next()).done) await pause();
  return step.value;
}
export function literalMatches(
  value: string,
  query: unknown,
  { matchCase = false }: LiteralOptions = {},
): LiteralMatch[] {
  validateQuery(query);
  if (!query) return [];
  return drain(
    scanLiteral(
      drain(prepareLiteral(value, matchCase)),
      matchCase ? query : fold(query),
    ),
  );
}
