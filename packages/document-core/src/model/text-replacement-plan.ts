// SPDX-License-Identifier: MPL-2.0
import { isNonEmpty } from "../collections/non-empty.js";
import { fieldEntries } from "./text-fields.js";
import { literalMatches, validateQuery } from "../search/literal.js";
import { slicePieces } from "../text/pieces.js";
import { propertyOf } from "../text/formatting-contributions.js";
import type { BlockId } from "../types/text.js";
import type { TextNodeKind } from "../types/document.js";
import type { StoredMark } from "../types/formatting.js";
import type { NonEmpty } from "../types/content.js";
import type {
  ReplacementState,
  ReplacementReadPort,
  ReplacementHost,
  TextReplacementReview,
  ReplacementAtom,
  ReplacementMatch,
  ReplacementWitness,
  ReplacementInsert,
  ReplacementOrigin,
  PreparedTextReplacement,
} from "./text-replacement-state.js";
function requireMatchContent<T>(
  values: readonly T[],
): asserts values is NonEmpty<T> {
  if (!isNonEmpty(values))
    throw Error("Replacement match has no character identities");
}
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
export function validateTextReplacement(
  input: unknown,
): asserts input is TextReplacementReview {
  const intent =
    input && typeof input === "object"
      ? (input as Record<string, unknown>)
      : null;
  if (
    !intent ||
    Object.keys(intent).some(
      (k) =>
        ![
          "kind",
          "query",
          "replacement",
          "matchCase",
          "scope",
          "targets",
        ].includes(k),
    ) ||
    intent.kind !== "textReplace" ||
    (intent.scope !== "one" && intent.scope !== "all") ||
    typeof intent.matchCase !== "boolean" ||
    typeof intent.replacement !== "string" ||
    /[\r\n\u2028\u2029]/.test(intent.replacement) ||
    !Array.isArray(intent.targets) ||
    !intent.targets.length ||
    (intent.scope === "one" && intent.targets.length !== 1)
  )
    throw Error("Invalid text replacement review");
  validateQuery(intent.query);
  if (!intent.query) throw Error("Enter text to find.");
}
function witness(
  state: ReplacementState,
  block: BlockId,
  from: number,
  to: number,
  atoms: NonEmpty<ReplacementAtom>,
): ReplacementWitness {
  const node = state.nodes[block],
    replica = node?.text && state.replicas[node.text];
  if (
    !node ||
    !replica ||
    (node.type !== "code" &&
      node.type !== "paragraph" &&
      node.type !== "text_field")
  )
    throw Error("Replacement text source is unavailable");
  const marks: [number, readonly StoredMark[]][] = [];
  for (const atom of atoms) {
    const last = marks.at(-1);
    if (last && same(last[1], atom.marks)) last[0]++;
    else marks.push([1, structuredClone(atom.marks)]);
  }
  const shape =
    node.type === "code"
      ? { type: node.type, language: node.language ?? null }
      : { type: node.type };
  return {
    block,
    ...shape,
    pieces: slicePieces(replica.pieces, from, to),
    marks,
  };
}
export function textReplacementMatches<S extends ReplacementState>(
  state: S,
  query: string,
  matchCase: boolean,
  host: ReplacementReadPort<S>,
): ReplacementMatch[] {
  const result: ReplacementMatch[] = [];
  for (const block of [
    ...fieldEntries(state).map(([, id]) => id),
    ...host.order(state),
  ]) {
    const atoms = host.read(state, block),
      value = atoms.map((a) => a.char).join("");
    for (const { from, to } of literalMatches(value, query, { matchCase })) {
      const selected = atoms.slice(from, to);
      requireMatchContent(selected);
      result.push({
        block,
        from,
        to,
        first: selected[0].id,
        text: selected.map((a) => a.char).join(""),
        atoms: selected,
        witness: witness(state, block, from, to, selected),
      });
    }
  }
  return result;
}
export function replacementMarks(
  type: TextNodeKind,
  atoms: NonEmpty<ReplacementAtom>,
): readonly StoredMark[] {
  if (type === "code" || type === "text_field") return [];
  return structuredClone(
    atoms[0].marks.filter(
      (mark) =>
        propertyOf(mark) !== "link" ||
        atoms.every((a) =>
          a.marks.some((m) => propertyOf(m) === "link" && same(m, mark)),
        ),
    ),
  );
}
export function prepareTextReplacement<S extends ReplacementState>(
  state: S,
  input: unknown,
  host: ReplacementHost<S>,
): PreparedTextReplacement | null {
  validateTextReplacement(input);
  const matches = textReplacementMatches(
      state,
      input.query,
      input.matchCase,
      host,
    ),
    byWitness = new Map(matches.map((m) => [JSON.stringify(m.witness), m])),
    keys = input.targets.map((w) => JSON.stringify(w)),
    reviewed = keys.map((key) =>
      key === undefined ? undefined : byWitness.get(key),
    );
  if (
    new Set(keys).size !== keys.length ||
    reviewed.some((match) => !match) ||
    (input.scope === "all" && keys.length !== matches.length)
  )
    throw host.fail("Replacement matches changed; review the updated result");
  const selected = reviewed.filter(
    (match): match is ReplacementMatch =>
      !!match && match.text !== input.replacement,
  );
  if (!selected.length) return null;
  const inserts: ReplacementInsert[] = [],
    origins: ReplacementOrigin[] = [],
    insertedLength = [...input.replacement].length;
  for (const match of selected) {
    if (input.replacement) {
      const start = host.gap(state, match.block, match.from),
        end = host.gap(state, match.block, match.to);
      origins.push({
        part: inserts.length,
        start,
        end,
        length: insertedLength,
      });
      inserts.push({
        kind: "insert",
        at: start,
        text: input.replacement,
        marks: replacementMarks(match.witness.type, match.atoms),
      });
    }
  }
  // Every selected match is nonempty. Publish all inserts and one owned deletion
  // atomically; origin metadata retains each replacement's independent endpoints.
  const ids = selected.flatMap((match) => match.atoms.map((a) => a.id));
  requireMatchContent(ids);
  return {
    intent: {
      kind: "batch",
      intents: [...inserts, { kind: "delete", ids }],
    },
    origins,
  };
}
