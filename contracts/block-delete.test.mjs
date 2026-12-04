// SPDX-License-Identifier: MPL-2.0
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
const op = (actor, seq, intent) => ({
  id: `${actor}:s:${seq}`,
  actor,
  stream: "s",
  seq,
  epoch: 1,
  intent,
});
function fixture(cell = false) {
  const nodes = {
    doc: { id: "doc", type: "doc", live: true, children: ["list", "notes"] },
    list: { id: "list", type: "ordered_list", live: true, children: ["item"] },
    item: {
      id: "item",
      type: "list_item",
      live: true,
      children: ["p", "image", "code"],
    },
    p: { id: "p", type: "paragraph", live: true },
    code: { id: "code", type: "code", live: true, language: "python" },
    image: { id: "image", type: "image", live: true, asset: "mock.png" },
    notes: { id: "notes", type: "paragraph", live: true },
  };
  if (cell) {
    nodes.doc.children = ["table"];
    Object.assign(nodes, {
      table: { id: "table", type: "table", live: true, children: ["row"] },
      row: { id: "row", type: "row", live: true, children: ["cell"] },
      cell: {
        id: "cell",
        type: "cell",
        live: true,
        children: ["list", "notes"],
      },
    });
  }
  return seed(nodes, {
    p: [{ text: "Example", marks: ["strong"] }],
    code: [{ text: "print(1)\n" }],
    notes: [{ text: "Notes" }],
  });
}
for (const cell of [false, true])
  for (const id of ["item", "list", "image", "code", "p"])
    test(`Shared Cut/Delete ${id} in ${cell ? "cell" : "doc"} restores exact identities`, () => {
      const s = fixture(cell),
        range = captureBlockRange(s, id),
        preview = previewCut(s, range),
        a = op("A", 1),
        cut = planCut(s, preview, a),
        del = planDelete(s, range, "backward", a);
      assert.deepEqual(cut.intent, del.intent);
      assert.deepEqual(cut.state, del.state);
      assert.equal(cut.state.nodes[id].live, false);
      assert.deepEqual(text(cut.state, "notes"), text(s, "notes"));
      const restored = apply(
        cut.state,
        op("A", 2, { kind: "undo", target: a.id }),
      );
      assert.deepEqual(copyBlocks(restored, range), copyBlocks(s, range));
      assert.deepEqual(text(restored, "p"), text(s, "p"));
      assert.deepEqual(text(restored, "code"), text(s, "code"));
      const redone = apply(
        restored,
        op("A", 3, { kind: "undo", target: "A:s:2" }),
      );
      assert.equal(redone.nodes[id].live, false);
    });
test("Stale Cut rejects a new contribution; unrelated sibling edits survive Undo", () => {
  const s = fixture(),
    r = captureBlockRange(s, "item"),
    preview = previewCut(s, r),
    changed = apply(
      s,
      op("B", 1, { kind: "insert", at: gapAt(s, "p", 2), text: "peer" }),
    );
  assert.throws(() => planCut(changed, preview, op("A", 1)), /changed/);
  const cut = planCut(s, preview, op("A", 1)).state,
    peer = apply(
      cut,
      op("B", 1, {
        kind: "insert",
        at: gapAt(cut, "notes", 5),
        text: " updated",
      }),
    );
  assert.throws(
    () =>
      apply(
        cut,
        op("C", 1, { kind: "insert", at: gapAt(s, "p", 2), text: "offline" }),
      ),
    /deleted|retired|cleared/i,
  );
  const restored = apply(peer, op("A", 2, { kind: "undo", target: "A:s:1" }));
  assert.equal(
    text(restored, "notes")
      .map((a) => a.char)
      .join(""),
    "Notes updated",
  );
  assert.deepEqual(text(restored, "p"), text(s, "p"));
});
import {
  previewListConversion,
  planListConversion,
} from "@cwhy/jade-core/conversion";
import { planAdjacentParagraph } from "@cwhy/jade-core/commands";
import { documentView } from "@cwhy/jade-core/document-read";
import { Room } from "@cwhy/jade-collaboration/room";
for (const cell of [false, true])
  for (const whole of ["item", "list"])
    test(`Interrupted ${whole} deletion keeps independent Notes in ${cell ? "cell" : "doc"}`, () => {
      const initial = fixture(cell),
        parent = cell ? "cell" : "doc";
      let s = planListConversion(
        initial,
        previewListConversion(initial, parent, "list", { items: ["item"] }),
        op("C", 1),
        { confirmLoss: true },
      ).state;
      s = planAdjacentParagraph(s, "p", op("N", 1), { side: "after" }).state;
      const independent = "N:s:1:paragraph";
      s = apply(
        s,
        op("N", 2, {
          kind: "insert",
          at: documentView(s).gapAt(independent, 0),
          text: "Independent Notes",
        }),
      );
      s = apply(s, op("C", 2, { kind: "undo", target: "C:s:1" }));
      const range = captureBlockRange(s, whole),
        preview = previewCut(s, range),
        before = copyBlocks(s, range);
      assert.doesNotMatch(
        JSON.stringify(preview.fragment),
        /Independent Notes/,
      );
      assert.match(JSON.stringify(preview.fragment), /print/);
      assert.match(JSON.stringify(preview.fragment), /mock.png/);
      const removed = planCut(s, preview, op("A", 1)).state;
      assert.equal(documentView(removed).parent(independent).id, parent);
      assert.equal(
        documentView(removed)
          .text(independent)
          .map((a) => a.char)
          .join(""),
        "Independent Notes",
      );
      const restored = apply(
        removed,
        op("A", 2, { kind: "undo", target: "A:s:1" }),
      );
      assert.deepEqual(copyBlocks(restored, range), before);
      assert.deepEqual(
        documentView(restored).node(parent).children,
        documentView(s).node(parent).children,
      );
    });
test("Undo retains a teammate contribution in the required replacement paragraph", () => {
  const s = fixture(),
    r = captureBlockRange(s, "p"),
    cut = planCut(s, previewCut(s, r), op("A", 1)).state,
    id = "A:s:1:block-replacement";
  const peer = apply(
      cut,
      op("B", 1, {
        kind: "insert",
        at: gapAt(cut, id, 0),
        text: "New contribution",
      }),
    ),
    restored = apply(peer, op("A", 2, { kind: "undo", target: "A:s:1" }));
  assert.deepEqual(restored.nodes.item.children, ["p", id, "image", "code"]);
  assert.equal(
    text(restored, id)
      .map((a) => a.char)
      .join(""),
    "New contribution",
  );
  assert.deepEqual(text(restored, "p"), text(s, "p"));
  const redo = apply(restored, op("A", 3, { kind: "undo", target: "A:s:2" }));
  assert.equal(
    text(redo, id)
      .map((a) => a.char)
      .join(""),
    "New contribution",
  );
});
test("Retained block lifecycle survives Room reload and duplicate delivery", () => {
  const s = fixture(),
    a = op(
      "A",
      1,
      planDelete(s, captureBlockRange(s, "item"), "forward", op("A", 1)).intent,
    );
  let room = new Room(s);
  const receipt = room.accept(a);
  assert.equal(receipt.outcome, "accepted", receipt.reason);
  room = new Room(null, JSON.parse(JSON.stringify(room.snapshot())));
  assert.deepEqual(room.accept(a), receipt);
  const undo = room.accept(op("A", 2, { kind: "undo", target: a.id }));
  assert.equal(undo.outcome, "accepted", undo.reason);
  assert.deepEqual(text(room.record.state, "p"), text(s, "p"));
});
import {
  planEnter,
  planTextFormat,
  planRichInsert,
} from "@cwhy/jade-core/commands";
import { captureRange } from "@cwhy/jade-core/selection";
for (const block of ["p", "code"])
  test(`Whole list deletion after Enter in ${block} restores the split and both owners' Undo`, () => {
    const initial = fixture(),
      r = captureRange(initial, { block, offset: 3 }, { block, offset: 3 }),
      split = planEnter(initial, r, op("B", 1)).state;
    const range = captureBlockRange(split, "list"),
      before = copyBlocks(split, range),
      removed = planDelete(split, range, "backward", op("A", 1)).state;
    const restored = apply(
      removed,
      op("A", 2, { kind: "undo", target: "A:s:1" }),
    );
    assert.deepEqual(copyBlocks(restored, range), before);
    const unsplit = apply(
      restored,
      op("B", 2, { kind: "undo", target: "B:s:1" }),
    );
    assert.deepEqual(
      copyBlocks(unsplit, captureBlockRange(unsplit, "list")),
      copyBlocks(initial, captureBlockRange(initial, "list")),
    );
  });
for (const change of ["format", "move"])
  test(`Cut rejects ${change} after the clipboard preview`, () => {
    const s = fixture(),
      preview = previewCut(s, captureBlockRange(s, "item"));
    const changed =
      change === "format"
        ? planTextFormat(
            s,
            captureRange(
              s,
              { block: "p", offset: 0 },
              { block: "p", offset: 3 },
            ),
            op("B", 1),
            { property: "em" },
          ).state
        : apply(
            s,
            op("B", 1, {
              kind: "batch",
              intents: [
                {
                  kind: "treePlace",
                  node: "list",
                  from: "doc",
                  parent: "doc",
                  before: null,
                  expected: null,
                },
              ],
            }),
          );
    assert.throws(() => planCut(changed, preview, op("A", 1)), /changed/);
    assert.ok(changed.nodes.item.live);
  });
test("Redo refuses to delete text added after restoration", () => {
  const s = fixture(),
    removed = planDelete(
      s,
      captureBlockRange(s, "item"),
      "forward",
      op("A", 1),
    ).state,
    restored = apply(removed, op("A", 2, { kind: "undo", target: "A:s:1" })),
    peer = apply(
      restored,
      op("B", 1, { kind: "insert", at: gapAt(restored, "p", 2), text: "New" }),
    );
  assert.throws(
    () => apply(peer, op("A", 3, { kind: "undo", target: "A:s:2" })),
    /changed/,
  );
  assert.equal(
    text(peer, "p")
      .map((a) => a.char)
      .join(""),
    "ExNewample",
  );
});
test("Deleting every root block supplies a caret; Undo restores the exact order", () => {
  const s = fixture(),
    range = captureBlockRange(s, "list", "notes"),
    plan = planDelete(s, range, "forward", op("A", 1));
  assert.deepEqual(plan.state.nodes.doc.children, ["A:s:1:block-replacement"]);
  assert.ok(plan.after);
  const restored = apply(
    plan.state,
    op("A", 2, { kind: "undo", target: "A:s:1" }),
  );
  assert.deepEqual(restored.nodes.doc.children, ["list", "notes"]);
});
test("Owned restoration cannot be forged as a public operation", () => {
  const s = fixture();
  assert.throws(
    () =>
      apply(
        s,
        op("A", 1, { kind: "blockDeletionActive", active: false, record: {} }),
      ),
    /internal|Restoration|Unknown|public/i,
  );
});
for (const direction of ["backward", "forward"])
  test(`Joined prose whole-block deletion after ${direction} join`, () => {
    const initial = seed(
      {
        doc: {
          id: "doc",
          type: "doc",
          live: true,
          children: ["a", "b", "tail"],
        },
        a: { id: "a", type: "paragraph", live: true },
        b: { id: "b", type: "paragraph", live: true },
        tail: { id: "tail", type: "paragraph", live: true },
      },
      {
        a: [{ text: "Alpha" }],
        b: [{ text: "Beta" }],
        tail: [{ text: "Tail" }],
      },
    );
    const pos =
        direction === "backward"
          ? { block: "b", offset: 0 }
          : { block: "a", offset: 5 },
      joined = planDelete(
        initial,
        captureRange(initial, pos, pos),
        direction,
        op("B", 1),
      ).state;
    const view = documentView(joined),
      first = view.order[0],
      range = captureBlockRange(joined, first),
      deleted = planDelete(joined, range, "forward", op("A", 1)).state;
    assert.deepEqual(
      documentView(deleted).order.map((id) =>
        documentView(deleted)
          .text(id)
          .map((a) => a.char)
          .join(""),
      ),
      ["Tail"],
    );
    const restored = apply(
      deleted,
      op("A", 2, { kind: "undo", target: "A:s:1" }),
    );
    assert.equal(
      documentView(restored)
        .text(first)
        .map((a) => a.char)
        .join(""),
      "AlphaBeta",
    );
    const separated = apply(
      restored,
      op("B", 2, { kind: "undo", target: "B:s:1" }),
    );
    assert.deepEqual(
      documentView(separated).order.map((id) =>
        documentView(separated)
          .text(id)
          .map((a) => a.char)
          .join(""),
      ),
      ["Alpha", "Beta", "Tail"],
    );
  });
test("Long formatted block deletion stores spans instead of repeating character histories", () => {
  const initial = seed(
      {
        doc: { id: "doc", type: "doc", live: true, children: ["p"] },
        p: { id: "p", type: "paragraph", live: true },
      },
      { p: [{ text: "x".repeat(40000) }] },
    ),
    range = captureRange(
      initial,
      { block: "p", offset: 0 },
      { block: "p", offset: 40000 },
    );
  const formatted = planTextFormat(initial, range, op("F", 1), {
      property: "strong",
    }).state,
    plan = planDelete(
      formatted,
      captureBlockRange(formatted, "p"),
      "forward",
      op("A", 1),
    );
  assert.ok(JSON.stringify(plan.intent).length < 16000);
  assert.ok(JSON.stringify(plan.state.effects["A:s:1"].inverse).length < 32000);
  const restored = apply(
    plan.state,
    op("A", 2, { kind: "undo", target: "A:s:1" }),
  );
  assert.deepEqual(text(restored, "p"), text(formatted, "p"));
});
test("Clients cannot inject an internal prepared deletion scope", () => {
  const s = fixture(),
    plan = planDelete(s, captureBlockRange(s, "item"), "forward", op("A", 1));
  assert.throws(
    () =>
      apply(s, op("A", 1, { ...plan.intent, prepared: { owned: ["notes"] } })),
    /invalid|Admission/,
  );
});
