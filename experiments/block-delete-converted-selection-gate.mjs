// SPDX-License-Identifier: MPL-2.0
import test from "node:test";
import assert from "node:assert/strict";
import { seed } from "@cwhy/jade-core/model";
import { apply } from "@cwhy/jade-core/admission";
import { documentView } from "@cwhy/jade-core/document-read";
import { captureBlockRange } from "@cwhy/jade-core/block-selection";
import {
  previewConversion,
  planConversion,
  previewListConversion,
  planListConversion,
} from "@cwhy/jade-core/conversion";
import { planDelete, previewCut, planCut } from "@cwhy/jade-core/commands";
const op = (actor, seq, intent) => ({
  id: `${actor}:s:${seq}`,
  actor,
  stream: "s",
  seq,
  epoch: 1,
  intent,
});
for (const inList of [false, true])
  test(`Whole displayed code selection owns every source; list=${inList}`, () => {
    const nodes = {
      doc: { id: "doc", type: "doc", live: true, children: ["a", "b", "tail"] },
      a: { id: "a", type: "paragraph", live: true },
      b: { id: "b", type: "paragraph", live: true },
      tail: { id: "tail", type: "paragraph", live: true },
    };
    if (inList) {
      nodes.doc.children = ["list", "tail"];
      Object.assign(nodes, {
        list: {
          id: "list",
          type: "ordered_list",
          live: true,
          children: ["one", "two"],
        },
        one: { id: "one", type: "list_item", live: true, children: ["a"] },
        two: { id: "two", type: "list_item", live: true, children: ["b"] },
      });
    }
    const initial = seed(nodes, {
        a: [{ text: "Alpha" }],
        b: [{ text: "Beta" }],
        tail: [{ text: "Tail" }],
      }),
      state = inList
        ? planListConversion(
            initial,
            previewListConversion(initial, "doc", "list"),
            op("C", 1),
          ).state
        : planConversion(
            initial,
            previewConversion(initial, "doc", ["a", "b"], "code"),
            op("C", 1),
          ).state;
    assert.equal(documentView(state).node("a").type, "code");
    assert.equal(
      documentView(state)
        .text("a")
        .map((a) => a.char)
        .join(""),
      "Alpha\nBeta",
    );
    const range = captureBlockRange(state, "a"),
      preview = previewCut(state, range);
    assert.deepEqual(
      preview.fragment.blocks.map((b) => b.type),
      ["code"],
    );
    assert.equal(
      preview.fragment.blocks[0].content.map((r) => r.text).join(""),
      "Alpha\nBeta",
    );
    const cut = planCut(state, preview, op("A", 1)),
      deleted = planDelete(state, range, "forward", op("A", 1));
    assert.deepEqual(cut.intent, deleted.intent);
    assert.deepEqual(
      documentView(cut.state).order.map((id) =>
        documentView(cut.state)
          .text(id)
          .map((a) => a.char)
          .join(""),
      ),
      ["Tail"],
    );
    const restored = apply(
      cut.state,
      op("A", 2, { kind: "undo", target: "A:s:1" }),
    );
    assert.equal(
      documentView(restored)
        .text("a")
        .map((a) => a.char)
        .join(""),
      "Alpha\nBeta",
    );
  });
