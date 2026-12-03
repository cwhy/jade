// SPDX-License-Identifier: MPL-2.0
import { documentView } from "../document/read.js";
import { planLogicalReplacement } from "../document/edit.js";
import { selectionStructure } from "./structure.js";
import {formatReader} from "../text/format-store.js";
import { visible } from "../text/formatting-contributions.js";
// Logical range capture/planning. No DOM, offsets persisted across edits, or new storage commands.
import {
  text,
  gapAt,
  resolveGap,
  apply,
  findCharacter,
} from "../model/engine.js";
import * as queries from "./text-query.js";
import { ReviewRequired } from "./text-query.js";
export { ReviewRequired } from "./text-query.js";
import { validateFragment } from "../fragment.js";
const clone = (x) => structuredClone(x);
export function textOrder(state) {
  return [...selectionStructure(state).order];
}
function owner(state, id) {
  return selectionStructure(state).parent(id);
}
// The algorithms are checked; this adapter still consumes the legacy model.
export const captureRange = (state, anchor, focus) => queries.captureRange(documentView(state), state.epoch, anchor, focus);
export const resolveRange = (state, range) => queries.resolveRange(documentView(state), state.epoch, range);
export const validateDestination = (state, range) => queries.validateDestination(documentView(state), state.epoch, range);
export { fragmentOf } from "./text-query.js";
// Native typing inherits the selected text's style, or the preceding character
// at a caret (the following character at block start). Preserve internal mark
// representations; clipboard normalization is a separate, external boundary.
export function insertionMarks(state, range) {
  const selected = range.slices[0]?.atoms[0];
  if (selected) return clone(selected.marks);
  const p = resolveGap(state, range.start),
    gap = gapAt(state, p.block, p.offset),
    atom = findCharacter(state, gap.left || gap.right)?.atom;
  const history=atom&&formatReader(state.formats)(atom.id);
  return clone(atom ? history ? visible(history) : atom.marks : []);
}
export function planReplace(
  state,
  range,
  fragment,
  op,
  { strict = false, inheritedMarks } = {},
) {
  fragment = validateFragment(fragment);
  if(range.logical)return planLogicalReplacement(state,range,fragment,op,{strict,inheritedMarks});
  if (strict) validateDestination(state, range);
  if (range.epoch !== state.epoch)
    throw new ReviewRequired("Document epoch changed");
  const intents = [];
  let staged = state;
  const push = (i) => {
    intents.push(i);
    staged = apply(state, { ...op, intent: { kind: "batch", intents } });
  };
  const first = range.slices[0];
  // Join before deleting: Undo restores selected identities before splitting at
  // the original owned boundaries. Deleting first loses the old cut affiliation.
  const parent = owner(state, first.block),
    selected = range.slices.map((s) => s.block);
  const adjacent =
    range.slices.every(
      (s) => s.type === "paragraph" && s.parent === parent?.id,
    ) &&
    selected.every(
      (id, i) =>
        parent.children[parent.children.indexOf(first.block) + i] === id,
    );
  if (adjacent)
    for (const s of range.slices.slice(1))
      push({ kind: "join", left: first.block, right: s.block });
  const before = resolveGap(staged, range.start),
    destination = gapAt(staged, before.block, before.offset);
  const ids = range.slices.flatMap((s) => s.atoms.map((a) => a.id));
  if (ids.length) push({ kind: "delete", ids });
  const after = resolveGap(staged, destination),
    insertion = gapAt(staged, after.block, after.offset);
  let at = resolveGap(staged, insertion),
    lastInserted = null;
  const code = staged.nodes[at.block].type === "code";
  const blocks = code
    ? [
        {
          type: "code",
          content: [
            {
              text: fragment.blocks
                .map((b) => b.content.map((c) => c.text).join(""))
                .join("\n"),
              marks: [],
            },
          ],
        },
      ]
    : fragment.blocks;
  if (
    blocks.some((b) => b.type !== "paragraph" && !(code && b.type === "code"))
  )
    throw new ReviewRequired(
      "This block type needs a structural paste command",
    );
  for (const [i, b] of blocks.entries()) {
    if (i) {
      const tail = `${op.id}:paste-block:${i}`;
      push({ kind: "split", at: gapAt(staged, at.block, at.offset), tail });
      at = { block: tail, offset: 0 };
    }
    const part = intents.length,
      atoms = [];
    for (const run of b.content)
      for (const char of run.text)
        atoms.push({
          id: `${op.id}:part:${part}:char:${atoms.length}`,
          char,
          marks: code
            ? clone(
                (inheritedMarks || []).filter((m) =>
                  [
                    "strong",
                    "em",
                    "underline",
                    "strike",
                    "highlight",
                    "color",
                  ].includes(typeof m === "string" ? m : m.type),
                ),
              )
            : clone(inheritedMarks ?? run.marks),
        });
    if (atoms.length) {
      const gap = gapAt(staged, at.block, at.offset);
      // A complete replacement can create an empty-text marker while staging its
      // deletion. The public batch must still refer to a gap present at admission;
      // the captured pre-deletion gap resolves through the retained erasure.
      const insertion =
        i === 0 && gap.codec === 3 && !state.boundaries[gap.boundary]
          ? destination
          : gap;
      push({ kind: "insert", at: insertion, atoms });
      lastInserted = atoms.at(-1).id;
      const found = findCharacter(staged, lastInserted);
      at = { block: found.block, offset: found.offset + 1 };
    }
  }
  return {
    intent: intents.length ? { kind: "batch", intents } : null,
    after: gapAt(staged, at.block, at.offset),
    state: staged,
    lastInserted,
  };
}
