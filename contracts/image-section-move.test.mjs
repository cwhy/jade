// SPDX-License-Identifier: MPL-2.0
import test from "node:test";
import assert from "node:assert/strict";
import { seed } from "@cwhy/jade-core/model";
import { apply, validate } from "@cwhy/jade-core/admission";
import { documentView } from "@cwhy/jade-core/document-read";
import { captureRange } from "@cwhy/jade-core/selection";
import { captureBlockRange } from "@cwhy/jade-core/block-selection";
import {
  planListConversion,
  previewListConversion,
} from "@cwhy/jade-core/conversion";
import {
  planBlockMove,
  previewBlockMove,
  previewImageSize,
  planDelete,
  planInsertBlock,
  planEnter,
  planAdjacentParagraph,
} from "@cwhy/jade-core/commands";
import {
  captureBodyContent,
  createBodyContent,
} from "@cwhy/jade-core/document-content";
import { Room } from "@cwhy/jade-collaboration/room";
import { replay } from "@cwhy/jade-collaboration/replay";
const op = (actor, seq = 1, intent) => ({
  id: `${actor}:gate:${seq}`,
  actor,
  stream: "gate",
  seq,
  epoch: 1,
  intent,
});
function fixture(cell, convert = true) {
  const nodes = {
    doc: { id: "doc", type: "doc", live: true, children: ["list"] },
    list: { id: "list", type: "ordered_list", live: true, children: ["item"] },
    item: {
      id: "item",
      type: "list_item",
      live: true,
      children: ["a", "image", "b"],
    },
    a: { id: "a", type: "paragraph", live: true },
    b: { id: "b", type: "paragraph", live: true },
    image: {
      id: "image",
      type: "image",
      live: true,
      asset: "a".repeat(64),
      width: 320,
      height: 180,
    },
  };
  if (cell) {
    nodes.doc.children = ["table"];
    Object.assign(nodes, {
      table: { id: "table", type: "table", live: true, children: ["row"] },
      row: { id: "row", type: "row", live: true, children: ["cell"] },
      cell: { id: "cell", type: "cell", live: true, children: ["list"] },
    });
  }
  const s = seed(nodes, { a: [{ text: "Example" }], b: [{ text: "Details" }] });
  return convert
    ? planListConversion(
        s,
        previewListConversion(s, cell ? "cell" : "doc", "list", {
          items: ["item"],
        }),
        op("author"),
      ).state
    : s;
}

const parent = (cell) => (cell ? "cell" : "doc");
const order = (s, cell) => documentView(s).node(parent(cell)).children;
const undo = (s, actor, seq = 2, target = `${actor}:gate:1`) =>
  apply(s, op(actor, seq, { kind: "undo", target }));
function move(s, direction = "up", image = "image") {
  const selection = captureBlockRange(s, image),
    preview = previewBlockMove(s, selection);
  assert.equal(preview.kind, "section");
  assert.equal(preview[direction], true);
  return planBlockMove(s, selection, op("mover"), { preview, direction });
}
for (const cell of [false, true]) {
  for (const direction of ["up", "down"])
    test(`${parent(cell)} image ${direction}, conversion Undo and movement Undo`, () => {
      const raw = fixture(cell, false),
        s = fixture(cell),
        original = structuredClone(s);
      let n = move(s, direction).state;
      const expected =
        direction === "up" ? ["image", "a", "b"] : ["a", "b", "image"];
      assert.deepEqual(order(n, cell), expected);
      assert.deepEqual(
        n.nodes.image,
        s.nodes.image,
        "moving does not recreate media",
      );
      n = undo(n, "author");
      validate(n);
      assert.deepEqual(order(n, cell), expected);
      assert.equal(documentView(n).node("a").type, "paragraph");
      n = undo(n, "mover");
      validate(n);
      assert.deepEqual(captureBodyContent(n), captureBodyContent(raw));
      n = undo(n, "mover", 3, "mover:gate:2");
      assert.deepEqual(order(n, cell), expected);
      assert.deepEqual(s, original);
    });
  for (const schedule of ["resize-first", "move-first"])
    test(`${parent(cell)} ${schedule} keeps independent resize`, () => {
      const s = fixture(cell),
        intent = move(s).intent;
      const resize = op("resizer", 1, {
        kind: "imageResize",
        image: "image",
        width: 160,
        expected: previewImageSize(s, "image"),
      });
      let n = s;
      for (const o of schedule === "resize-first"
        ? [resize, op("mover", 1, intent)]
        : [op("mover", 1, intent), resize])
        n = apply(n, o);
      n = undo(n, "mover");
      assert.equal(n.nodes.image.displayWidth, 160);
      assert.deepEqual(order(n, cell), ["a", "image", "b"]);
      n = undo(n, "resizer");
      assert.deepEqual(n.nodes.image, s.nodes.image);
      validate(n);
    });
  test(`${parent(cell)} delete moved image, restore before move Undo`, () => {
    const s = move(fixture(cell)).state;
    const d = planDelete(
      s,
      captureBlockRange(s, "image"),
      "forward",
      op("deleter"),
    ).state;
    assert.throws(() => undo(d, "mover"), /Restore|retired|deleted/);
    let n = undo(d, "deleter");
    assert.deepEqual(captureBodyContent(n), captureBodyContent(s));
    n = undo(n, "mover");
    assert.deepEqual(order(n, cell), ["a", "image", "b"]);
    validate(n);
  });
  test(`${parent(cell)} stale image menu refuses changed neighbor`, () => {
    const s = fixture(cell),
      selection = captureBlockRange(s, "image"),
      preview = previewBlockMove(s, selection);
    const n = planAdjacentParagraph(s, "a", op("peer")).state;
    assert.throws(
      () =>
        planBlockMove(n, selection, op("mover"), { preview, direction: "up" }),
      /Block order changed/,
    );
  });
  test(`${parent(cell)} reload, duplicate replay and portable content`, () => {
    const s = fixture(cell),
      room = new Room(s),
      action = op("mover", 1, move(s).intent);
    let record = room.snapshot();
    const receipt = room.accept(action);
    assert.equal(receipt.outcome, "accepted", receipt.reason);
    record = replay(record, { op: action, receipt });
    assert.deepEqual(record, room.snapshot());
    const reload = new Room(null, JSON.parse(JSON.stringify(record)));
    assert.deepEqual(reload.accept(action), receipt);
    const state = reload.snapshot().state;
    validate(state);
    assert.deepEqual(order(state, cell), ["image", "a", "b"]);
    const body = captureBodyContent(state),
      copied = createBodyContent(body, { namespace: "image-copy" }).state;
    const normalize = (value) =>
      JSON.parse(
        JSON.stringify(value, (key, value) =>
          key === "sourceId" ? undefined : value,
        ),
      );
    assert.deepEqual(normalize(captureBodyContent(copied)), normalize(body));
    assert.notEqual(
      captureBodyContent(copied).root.sourceId,
      body.root.sourceId,
    );
  });
  for (const schedule of ["enter-first", "move-first"])
    test(`${parent(cell)} offline Enter ${schedule} keeps image and text`, () => {
      const s = fixture(cell),
        at = captureRange(
          s,
          { block: "a", offset: 3 },
          { block: "a", offset: 3 },
        );
      const enter = op("peer", 1, planEnter(s, at, op("peer")).intent),
        movement = op("mover", 1, move(s).intent);
      let n = s;
      for (const o of schedule === "enter-first"
        ? [enter, movement]
        : [movement, enter])
        n = apply(n, o);
      assert.deepEqual(order(n, cell), ["image", "a", "b"]);
      assert.equal(
        documentView(n)
          .text("a")
          .map((x) => x.char)
          .join(""),
        "Exa\nmple",
      );
      n = undo(n, "mover");
      assert.equal(
        documentView(n)
          .text("a")
          .map((x) => x.char)
          .join(""),
        "Exa\nmple",
      );
      validate(n);
    });
  for (const schedule of ["complete-first", "move-first"])
    test(`${parent(cell)} pending upload ${schedule} preserves generation`, () => {
      let s = fixture(cell, false);
      s = apply(s, op("remove", 1, { kind: "imageDelete", image: "image" }));
      const sel = captureRange(
        s,
        { block: "a", offset: 7 },
        { block: "a", offset: 7 },
      );
      s = planInsertBlock(s, sel, op("uploader"), {
        type: "image",
        slot: "mock-slot-00000001",
        width: 320,
        height: 180,
      }).state;
      s = planListConversion(
        s,
        previewListConversion(s, parent(cell), "list", { items: ["item"] }),
        op("author"),
      ).state;
      const image = "uploader:gate:1:image",
        generation = s.pendingMedia[image].generation;
      const movement = op("mover", 1, move(s, "up", image).intent),
        completion = op("system", 1, {
          kind: "imageComplete",
          image,
          generation,
          asset: "b".repeat(64),
          mime: "image/png",
          bytes: 100,
          width: 320,
          height: 180,
        });
      let n = s;
      for (const o of schedule === "complete-first"
        ? [completion, movement]
        : [movement, completion]) {
        n = apply(n, o);
        if (o === movement && schedule === "move-first")
          assert.equal(n.pendingMedia[image].generation, generation);
      }
      assert.deepEqual(order(n, cell), [image, "a", "b"]);
      assert.equal(n.nodes[image].asset, "b".repeat(64));
      assert.equal(n.pendingMedia[image], undefined);
      n = undo(n, "mover");
      assert.equal(n.nodes[image].asset, "b".repeat(64));
      validate(n);
    });
}

for (const cell of [false, true])
  for (const schedule of ["insert-first", "undo-first"])
    test(`${parent(cell)} code exit next to moved image, ${schedule}`, () => {
      const moved = move(fixture(cell), "down").state;
      const insert = op(
        "peer",
        1,
        planAdjacentParagraph(moved, "b", op("peer")).intent,
      );
      let n = moved;
      if (schedule === "undo-first") n = undo(n, "mover");
      n = apply(n, insert);
      if (schedule === "insert-first") {
        assert.deepEqual(order(n, cell), [
          "a",
          "b",
          "peer:gate:1:paragraph",
          "image",
        ]);
        n = undo(n, "mover");
      }
      assert.deepEqual(order(n, cell), [
        "a",
        "image",
        "b",
        "peer:gate:1:paragraph",
      ]);
      n = undo(n, "peer");
      assert.deepEqual(order(n, cell), ["a", "image", "b"]);
      validate(n);
    });
