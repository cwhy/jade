// SPDX-License-Identifier: MPL-2.0
import test from "node:test";
import assert from "node:assert/strict";
import { seed } from "@cwhy/jade-core/model";
import { Room } from "@cwhy/jade-collaboration/room";
import { replay } from "@cwhy/jade-collaboration/replay";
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
for (const cell of [false, true])
  for (const inList of [false, true])
    test(`Whole displayed code selection owns every source; list=${inList}, cell=${cell}`, () => {
      const nodes = {
        doc: {
          id: "doc",
          type: "doc",
          live: true,
          children: ["a", "b", "tail"],
        },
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
      const parent = cell ? "cell" : "doc";
      if (cell) {
        const children = nodes.doc.children;
        nodes.doc.children = ["table"];
        Object.assign(nodes, {
          table: { id: "table", type: "table", live: true, children: ["row"] },
          row: { id: "row", type: "row", live: true, children: ["cell"] },
          cell: { id: "cell", type: "cell", live: true, children },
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
              previewListConversion(initial, parent, "list"),
              op("C", 1),
            ).state
          : planConversion(
              initial,
              previewConversion(initial, parent, ["a", "b"], "code"),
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
      const anchor = documentView(state).gapAt("a", 8);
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
      let room = new Room(state),
        replayed = room.snapshot();
      const deletion = op("A", 1, cut.intent),
        receipt = room.accept(deletion);
      assert.equal(receipt.outcome, "accepted", receipt.reason);
      replayed = replay(replayed, { op: deletion, receipt });
      assert.deepEqual(replayed, room.record);
      room = new Room(null, JSON.parse(JSON.stringify(room.snapshot())));
      assert.deepEqual(room.accept(deletion), receipt);
      assert.equal(
        room.accept(op("A", 2, { kind: "undo", target: deletion.id })).outcome,
        "accepted",
      );
      assert.equal(
        documentView(room.record.state)
          .text("a")
          .map((a) => a.char)
          .join(""),
        "Alpha\nBeta",
      );
      const peer = op("B", 1, { kind: "insert", at: anchor, text: "X" });
      const edited = apply(state, peer);
      assert.throws(() => apply(edited, deletion), /changed/);
      assert.throws(() => apply(cut.state, peer), /retired|deleted/);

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
      assert.deepEqual(
        documentView(restored).resolveGap(anchor),
        documentView(state).resolveGap(anchor),
      );
      const redone = apply(
        restored,
        op("A", 3, { kind: "undo", target: "A:s:2" }),
      );
      assert.deepEqual(documentView(redone).order, ["tail"]);
    });

for (const attachment of [false])
  test(`Converted list selection preserves unselected content; attachment=${attachment}`, () => {
    const nodes = {
      doc: { id: "doc", type: "doc", live: true, children: ["list", "tail"] },
      list: {
        id: "list",
        type: "ordered_list",
        live: true,
        children: ["one", "two", "three"],
      },
      one: { id: "one", type: "list_item", live: true, children: ["a"] },
      two: {
        id: "two",
        type: "list_item",
        live: true,
        children: attachment ? ["b", "image", "c"] : ["b", "c"],
      },
      three: { id: "three", type: "list_item", live: true, children: ["d"] },
      image: { id: "image", type: "image", live: true, asset: "mock.png" },
      ...Object.fromEntries(
        ["a", "b", "c", "d", "tail"].map((id) => [
          id,
          { id, type: "paragraph", live: true },
        ]),
      ),
    };
    if (!attachment) delete nodes.image;
    const initial = seed(
      nodes,
      Object.fromEntries(
        ["a", "b", "c", "d", "tail"].map((id) => [id, [{ text: id }]]),
      ),
    );
    const converted = planListConversion(
      initial,
      previewListConversion(initial, "doc", "list", { items: ["two"] }),
      op("C", 1),
    ).state;
    const before = documentView(converted),
      range = captureBlockRange(converted, "b");
    const deleted = planDelete(converted, range, "forward", op("A", 1)).state;
    const view = documentView(deleted);
    assert.equal(view.node("a").type, before.node("a").type);
    assert.equal(view.node("d").type, before.node("d").type);
    assert.equal(
      view
        .text("d")
        .map((a) => a.char)
        .join(""),
      "d",
    );
    if (attachment) {
      assert.equal(view.node("image").asset, "mock.png");
      assert.equal(view.node("c").type, "code");
      assert.equal(
        view
          .text("c")
          .map((a) => a.char)
          .join(""),
        "c",
      );
    }
    const restored = apply(
      deleted,
      op("A", 2, { kind: "undo", target: "A:s:1" }),
    );
    assert.deepEqual(documentView(restored).order, before.order);
  });
