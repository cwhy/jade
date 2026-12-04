// SPDX-License-Identifier: MPL-2.0
import test from "node:test";
import assert from "node:assert/strict";
import { seed } from "@cwhy/jade-core/model";
import { apply } from "@cwhy/jade-core/admission";
import { captureRange } from "@cwhy/jade-core/selection";
import { captureBlockRange } from "@cwhy/jade-core/block-selection";
import { documentView } from "@cwhy/jade-core/document-read";
import {
  previewListSelectionConversion,
  planListConversion,
} from "@cwhy/jade-core/conversion";
const op = (actor, seq, intent) => ({
  actor,
  stream: "s",
  seq,
  id: `${actor}:s:${seq}`,
  epoch: 1,
  intent,
});
function fixture(cell = false, bullet = false, rich = false) {
  const nodes = {
    doc: { id: "doc", type: "doc", live: true, children: ["list", "tail"] },
    list: {
      id: "list",
      type: bullet ? "bullet_list" : "ordered_list",
      live: true,
      children: ["one", "two", "three"],
    },
    one: { id: "one", type: "list_item", live: true, children: ["a"] },
    two: {
      id: "two",
      type: "list_item",
      live: true,
      children: rich ? ["b", "image", "code", "c"] : ["b"],
    },
    three: { id: "three", type: "list_item", live: true, children: ["d"] },
    ...Object.fromEntries(
      ["a", "b", "c", "d", "tail"].map((id) => [
        id,
        { id, type: "paragraph", live: true },
      ]),
    ),
  };
  if (rich)
    Object.assign(nodes, {
      image: { id: "image", type: "image", live: true, asset: "mock.png" },
      code: { id: "code", type: "code", live: true, language: "python" },
    });
  else delete nodes.c;
  if (cell) {
    nodes.doc.children = ["table"];
    Object.assign(nodes, {
      table: { id: "table", type: "table", live: true, children: ["row"] },
      row: { id: "row", type: "row", live: true, children: ["cell"] },
      cell: {
        id: "cell",
        type: "cell",
        live: true,
        children: ["list", "tail"],
      },
    });
  }
  const input = Object.fromEntries(
    Object.values(nodes)
      .filter((n) => ["paragraph", "code"].includes(n.type))
      .map((n) => [n.id, [{ text: n.id }]]),
  );
  return seed(nodes, input);
}
const r = (s, a, b = a) =>
  captureRange(
    s,
    { block: a, offset: 0 },
    { block: b, offset: documentView(s).length(b) },
  );
for (const cell of [false, true])
  for (const bullet of [false, true])
    for (const mode of [
      "caret",
      "item",
      "list",
      "rich-range",
      "rich-item",
      "backwards",
    ])
      test(`${cell ? "cell" : "doc"} ${bullet ? "bullet" : "number"} ${mode}: toolbar preview preserves qualified scope and identities`, () => {
        const rich = mode.startsWith("rich"),
          s = fixture(cell, bullet, rich),
          before = JSON.stringify(s);
        let range =
          mode === "item" || mode === "rich-item"
            ? captureBlockRange(s, "two")
            : mode === "list"
              ? captureBlockRange(s, "list")
              : rich
                ? r(s, "b", "c")
                : mode === "backwards"
                  ? captureRange(
                      s,
                      { block: "d", offset: 1 },
                      { block: "b", offset: 0 },
                    )
                  : captureRange(
                      s,
                      { block: "b", offset: 0 },
                      { block: "b", offset: 0 },
                    );
        const lease = previewListSelectionConversion(s, range);
        assert.equal(
          lease.itemCount,
          mode === "list" ? 3 : mode === "backwards" ? 2 : 1,
        );
        assert.equal(JSON.stringify(s), before);
        if (!range.kind) {
          assert.deepEqual(lease.selection.anchor, range.anchor);
          assert.deepEqual(lease.selection.focus, range.focus);
        }
        const result = planListConversion(s, lease.preview, op("A", 1)).state,
          v = documentView(result);
        assert.equal(v.node(v.sourceId("b")).type, "code");
        const restored = apply(
          result,
          op("A", 2, { kind: "undo", target: "A:s:1" }),
        );
        assert.equal(documentView(restored).node("b").type, "paragraph");
        assert.deepEqual(
          documentView(restored).text("b"),
          documentView(s).text("b"),
        );
        v.resolveGap(lease.selection.anchor);
        v.resolveGap(lease.selection.focus);
        if (rich) {
          assert.equal(v.node("image").asset, "mock.png");
          assert.equal(v.node("code").language, "python");
          assert.equal(v.node("c").type, "code");
        }
      });
test("Partial rich-item text is not widened to unselected sibling blocks", () => {
  const s = fixture(false, false, true);
  assert.throws(
    () => previewListSelectionConversion(s, r(s, "b")),
    /complete items/,
  );
});
test("Mixed list and outside text is rejected; plain text returns the ordinary conversion path", () => {
  const s = fixture();
  assert.throws(
    () => previewListSelectionConversion(s, r(s, "b", "tail")),
    /complete items/,
  );
  assert.equal(previewListSelectionConversion(s, r(s, "tail")), null);
});
test("Formatting loss remains reviewed and stale formatting is rejected", () => {
  let s = fixture();
  s = apply(
    s,
    op("B", 1, {
      kind: "format",
      ids: documentView(s)
        .text("b")
        .map((a) => a.id),
      property: "strong",
      value: "strong",
    }),
  );
  const lease = previewListSelectionConversion(s, r(s, "b"));
  assert.equal(lease.preview.loss.formattedCharacters, 1);
  assert.throws(
    () => planListConversion(s, lease.preview, op("A", 1)),
    /formatting loss/,
  );
  assert.ok(
    planListConversion(s, lease.preview, op("A", 1), { confirmLoss: true })
      .state,
  );
  const changed = apply(
    s,
    op("B", 2, {
      kind: "format",
      ids: documentView(s)
        .text("b")
        .map((a) => a.id),
      property: "em",
      value: "em",
    }),
  );
  assert.throws(
    () =>
      planListConversion(changed, lease.preview, op("A", 1), {
        confirmLoss: true,
      }),
    /changed|review/i,
  );
});
test("A neighboring item can convert after an earlier item split the displayed list", () => {
  const s = fixture(),
    first = planListConversion(
      s,
      previewListSelectionConversion(s, r(s, "b")).preview,
      op("A", 1),
    ).state;
  const lease = previewListSelectionConversion(first, r(first, "d"));
  const next = planListConversion(first, lease.preview, op("A", 2)).state;
  assert.equal(documentView(next).node("d").type, "code");
});

test("Nested text does not implicitly convert its unselected parent item", () => {
  const s = seed(
    {
      doc: { id: "doc", type: "doc", live: true, children: ["list"] },
      list: { id: "list", type: "bullet_list", live: true, children: ["item"] },
      item: {
        id: "item",
        type: "list_item",
        live: true,
        children: ["a", "nested"],
      },
      nested: {
        id: "nested",
        type: "ordered_list",
        live: true,
        children: ["sub"],
      },
      sub: { id: "sub", type: "list_item", live: true, children: ["b"] },
      a: { id: "a", type: "paragraph", live: true },
      b: { id: "b", type: "paragraph", live: true },
    },
    { a: [{ text: "parent" }], b: [{ text: "child" }] },
  );
  assert.throws(
    () => previewListSelectionConversion(s, r(s, "b")),
    /complete items/,
  );
  const whole = previewListSelectionConversion(s, captureBlockRange(s, "item"));
  const converted = planListConversion(s, whole.preview, op("A", 1)).state;
  assert.equal(
    documentView(converted)
      .text("a")
      .map((a) => a.char)
      .join(""),
    "parent\nchild",
  );
});
