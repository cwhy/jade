// SPDX-License-Identifier: MPL-2.0
import {
  validateDestination,
  ReviewRequired,
} from "../selection/text-query.js";
import type { DocumentReadView } from "../types/document.js";
import type { TextSelection, StableGap } from "../types/selection.js";
import type { CharacterId } from "../types/text.js";
import type { NonEmpty } from "../types/content.js";
import type {
  PlainTextInsert,
  DeleteCharacters,
} from "../types/text-commands.js";
import type { CaretCommandPlan } from "../types/table-commands.js";

export interface CodeIndentBatch {
  readonly kind: "batch";
  readonly intents: NonEmpty<PlainTextInsert | DeleteCharacters>;
}
export interface CodeIndentPort<S, I> {
  view(state: S): DocumentReadView;
  apply(state: S, intent: CodeIndentBatch): S;
  insertLiteral(state: S, range: TextSelection): CaretCommandPlan<S, I>;
}
export type CodeIndentPlan<S, I> =
  | CaretCommandPlan<S, I | null>
  | {
      readonly intent: CodeIndentBatch;
      readonly state: S;
      readonly selection: Pick<TextSelection, "epoch" | "anchor" | "focus">;
      readonly after: StableGap;
    };

export function planCodeIndent<S extends { readonly epoch: number }, I>(
  state: S,
  range: TextSelection,
  port: CodeIndentPort<S, I>,
  { outdent = false }: { readonly outdent?: boolean } = {},
): CodeIndentPlan<S, I> {
  const view = port.view(state);
  validateDestination(view, state.epoch, range);
  if (range.slices.length !== 1 || range.slices[0].type !== "code")
    throw new ReviewRequired("Indent requires a single code block");
  if (range.collapsed && !outdent) return port.insertLiteral(state, range);
  const slice = range.slices[0],
    atoms = view.text(slice.block),
    starts = [0];
  for (let i = 0; i < atoms.length; i++)
    if (atoms[i]!.char === "\n") starts.push(i + 1);
  const first = starts.findLastIndex((p) => p <= slice.from),
    end = range.collapsed ? slice.to : Math.max(slice.from, slice.to - 1),
    last = starts.findLastIndex((p) => p <= end),
    intents: (PlainTextInsert | DeleteCharacters)[] = [];
  for (const offset of starts.slice(first, last + 1)) {
    if (outdent) {
      const ids: CharacterId[] = [];
      for (let i = offset; i < offset + 2; i++) {
        const atom = atoms[i];
        if (!atom || atom.boundary || atom.char !== " ") break;
        ids.push(atom.id);
      }
      const [head, ...tail] = ids;
      if (head !== undefined)
        intents.push({ kind: "delete", ids: [head, ...tail] });
    } else
      intents.push({
        kind: "insert",
        at: view.gapAt(slice.block, offset),
        text: "  ",
        marks: [],
      });
  }
  const [head, ...tail] = intents;
  if (!head) return { intent: null, state, after: range.start };
  const intent: CodeIndentBatch = { kind: "batch", intents: [head, ...tail] };
  // Preserve direction and selected identities. The gap is a fallback, not a
  // second exclusive destination: indentation may precede the first selected atom.
  return {
    intent,
    state: port.apply(state, intent),
    selection: { epoch: range.epoch, anchor: range.anchor, focus: range.focus },
    after: range.start,
  };
}
