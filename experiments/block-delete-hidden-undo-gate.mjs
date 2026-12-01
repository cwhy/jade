// SPDX-License-Identifier: MPL-2.0
// Historical rejected proposal: user chose restoration-first on December 1.
// Assertion retained as evidence; this is NOT an active acceptance gate.
// Accepted behavior lives in contracts/block-delete-restoration-first.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { seed, gapAt, text } from "@cwhy/jade-core/model";
import { apply } from "@cwhy/jade-core/admission";
import { captureBlockRange } from "@cwhy/jade-core/block-selection";
import {
  previewCut,
  planCut,
  planDelete,
  copyBlocks,
} from "@cwhy/jade-core/commands";
import {
  previewListConversion,
  planListConversion,
} from "@cwhy/jade-core/conversion";
import { planAdjacentParagraph } from "@cwhy/jade-core/commands";
import { documentView } from "@cwhy/jade-core/document-read";
import { Room } from "@cwhy/jade-collaboration/room";
import {
  planEnter,
  planTextFormat,
  planRichInsert,
} from "@cwhy/jade-core/commands";
import { captureRange } from "@cwhy/jade-core/selection";
const op = (actor, seq, intent) => ({
  id: `${actor}:s:${seq}`,
  actor,
  stream: "s",
  seq,
  epoch: 1,
  intent,
});
test("A teammate can undo a joined boundary while the whole block is deleted", () => {
  const initial = seed(
    {
      doc: { id: "doc", type: "doc", live: true, children: ["a", "b", "tail"] },
      a: { id: "a", type: "paragraph", live: true },
      b: { id: "b", type: "paragraph", live: true },
      tail: { id: "tail", type: "paragraph", live: true },
    },
    { a: [{ text: "Alpha" }], b: [{ text: "Beta" }], tail: [{ text: "Tail" }] },
  );
  const r = captureRange(
      initial,
      { block: "b", offset: 0 },
      { block: "b", offset: 0 },
    ),
    joined = planDelete(initial, r, "backward", op("B", 1)).state,
    deleted = planDelete(
      joined,
      captureBlockRange(joined, "a"),
      "forward",
      op("A", 1),
    ).state;
  const peer = apply(deleted, op("B", 2, { kind: "undo", target: "B:s:1" })),
    restored = apply(peer, op("A", 2, { kind: "undo", target: "A:s:1" }));
  assert.deepEqual(
    documentView(restored).order.map((id) =>
      documentView(restored)
        .text(id)
        .map((a) => a.char)
        .join(""),
    ),
    ["Alpha", "Beta", "Tail"],
  );
});
