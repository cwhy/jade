// SPDX-License-Identifier: MPL-2.0
import test from "node:test";
import assert from "node:assert/strict";
import { seed } from "@cwhy/jade-core/model";
import { immutable } from "@cwhy/jade-core/immutability";
import { apply, validate } from "@cwhy/jade-core/admission";
import { documentView } from "@cwhy/jade-core/document-read";
import { captureRange } from "@cwhy/jade-core/selection";
import {
  planListConversion,
  previewListConversion,
  planConversion,
  previewConversion,
} from "@cwhy/jade-core/conversion";
import {
  planSectionMove,
  previewSectionMove,
  planAdjacentParagraph,
  planEnter,
  planDelete,
} from "@cwhy/jade-core/commands";
import { captureBlockRange } from "@cwhy/jade-core/block-selection";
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
    image: { id: "image", type: "image", live: true, asset: "mock.png" },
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
const parent = (cell) => (cell ? "cell" : "doc"),
  note = "peer:gate:1:paragraph";
const moved = (s, cell, actor = "mover") =>
  planSectionMove(
    s,
    previewSectionMove(s, parent(cell), "a", "down"),
    op(actor),
  ).state;
const undo = (s, actor, target = `${actor}:gate:1`, seq = 2) =>
  apply(s, op(actor, seq, { kind: "undo", target }));
const order = (s, cell) => documentView(s).node(parent(cell)).children;
const leaves = (s) => {
  const v = documentView(s),
    result = [];
  const walk = (id) => {
    const n = v.node(id);
    if (n.children) n.children.forEach(walk);
    else if (n.text)
      result.push(
        v
          .text(id)
          .map((a) => a.char)
          .join(""),
      );
    else result.push(n.type);
  };
  walk(s.root);
  return result;
};
for (const cell of [false, true])
  for (const side of ["before", "after"])
    for (const schedule of ["birth-first", "move-undo-first"])
      test(`${parent(cell)} ${side} insertion, ${schedule}`, () => {
        const s = moved(fixture(cell), cell),
          intent = planAdjacentParagraph(s, "a", op("peer"), { side }).intent;
        let n = s;
        if (schedule === "move-undo-first") n = undo(n, "mover");
        n = apply(n, op("peer", 1, intent));
        validate(n);
        if (schedule === "birth-first") {
          assert.deepEqual(
            order(n, cell),
            side === "after"
              ? ["image", "a", note, "b"]
              : ["image", note, "a", "b"],
          );
          n = undo(n, "mover");
        }
        assert.deepEqual(order(n, cell), ["a", "image", note, "b"]);
        n = undo(n, "author");
        assert.deepEqual(leaves(n), ["Example", "image", "", "Details"]);
        assert.equal(documentView(n).parent(note).id, parent(cell));
        n = undo(n, "peer");
        assert.deepEqual(
          captureBodyContent(n),
          captureBodyContent(fixture(cell, false)),
        );
        n = undo(n, "peer", "peer:gate:2", 3);
        assert.deepEqual(leaves(n), ["Example", "image", "", "Details"]);
      });
for (const cell of [false, true])
  test(`${parent(cell)} conversion Undo first keeps observed insertion with moved Body`, () => {
    let n = moved(fixture(cell), cell);
    n = planAdjacentParagraph(n, "a", op("peer")).state;
    n = undo(n, "author");
    assert.deepEqual(order(n, cell), ["image", "a", note, "b"]);
    assert.equal(documentView(n).node("a").type, "paragraph");
    n = undo(n, "mover");
    assert.deepEqual(leaves(n), ["Example", "image", "", "Details"]);
    const body = captureBodyContent(n),
      copy = createBodyContent(body, { namespace: "copy" }).state;
    assert.deepEqual(leaves(copy), leaves(n));
  });
for (const cell of [false, true])
  for (const first of ["insert", "move"])
    test(`${parent(cell)} pre-move offline insertion ${first} first preserves original gap`, () => {
      const s = fixture(cell),
        birth = op("peer", 1, planAdjacentParagraph(s, "a", op("peer")).intent),
        move = op(
          "mover",
          1,
          previewSectionMove(s, parent(cell), "a", "down").intent,
        );
      let n = s;
      if (first === "insert") {
        n = apply(n, birth);
        assert.throws(() => apply(n, move), /order changed/);
        n = planSectionMove(
          n,
          previewSectionMove(n, parent(cell), "a", "down"),
          op("mover"),
        ).state;
        n = planSectionMove(
          n,
          previewSectionMove(n, parent(cell), "a", "down"),
          op("mover", 2),
        ).state;
      } else {
        n = apply(n, move);
        n = apply(n, birth);
      }
      assert.deepEqual(order(n, cell), [note, "image", "a", "b"]);
    });
for (const cell of [false, true])
  test(`${parent(cell)} later move across Notes is not overridden by earlier birth`, () => {
    let n = moved(fixture(cell), cell);
    n = planAdjacentParagraph(n, "a", op("peer")).state;
    n = moved(n, cell, "later");
    assert.deepEqual(order(n, cell), ["image", note, "a", "b"]);
    n = undo(n, "later");
    assert.deepEqual(order(n, cell), ["image", "a", note, "b"]);
    n = undo(n, "mover");
    assert.deepEqual(order(n, cell), ["a", "image", note, "b"]);
  });
for (const cell of [false, true])
  for (const first of ["birth", "enter"])
    test(`${parent(cell)} original offline Enter ${first} first`, () => {
      const raw = fixture(cell, false),
        point = { block: "a", offset: 3 },
        s = moved(fixture(cell), cell);
      const birth = op(
          "peer",
          1,
          planAdjacentParagraph(s, "a", op("peer")).intent,
        ),
        enter = op(
          "typer",
          1,
          planEnter(raw, captureRange(raw, point, point), op("typer")).intent,
        );
      let n = s;
      for (const a of first === "birth" ? [birth, enter] : [enter, birth])
        n = apply(n, a);
      assert.deepEqual(order(n, cell), ["image", "a", note, "b"]);
      assert.deepEqual(leaves(n), ["image", "Exa\nmple", "", "Details"]);
      n = undo(n, "typer");
      assert.deepEqual(order(n, cell), ["image", "a", note, "b"]);
    });
for (const cell of [false, true])
  test(`${parent(cell)} duplicate, replay and serialized insertion with movement`, () => {
    const raw = fixture(cell, false),
      base = fixture(cell),
      s = moved(base, cell),
      room = new Room(raw);
    let record = room.snapshot();
    const actions = [
      op(
        "author",
        1,
        previewListConversion(raw, parent(cell), "list", { items: ["item"] })
          .intent,
      ),
      op(
        "mover",
        1,
        previewSectionMove(base, parent(cell), "a", "down").intent,
      ),
      op("peer", 1, planAdjacentParagraph(s, "a", op("peer")).intent),
    ];
    for (const action of actions) {
      const receipt = room.accept(action);
      assert.equal(receipt.outcome, "accepted", receipt.reason);
      record = replay(record, { op: action, receipt });
      assert.deepEqual(record, room.snapshot());
    }
    const loaded = new Room(null, JSON.parse(JSON.stringify(record)));
    assert.deepEqual(loaded.accept(actions[2]), room.accept(actions[2]));
    assert.deepEqual(order(loaded.snapshot().state, cell), [
      "image",
      "a",
      note,
      "b",
    ]);
  });

for (const cell of [false, true])
  test(`${parent(cell)} insertion authored before a later move arrives after it`, () => {
    const s = moved(fixture(cell), cell),
      birth = op("peer", 1, planAdjacentParagraph(s, "a", op("peer")).intent);
    const later = moved(s, cell, "later");
    const n = apply(later, birth);
    assert.deepEqual(order(n, cell), ["image", note, "b", "a"]);
  });
for (const cell of [false, true])
  test(`${parent(cell)} inserted paragraph survives its neighbor deletion and restoration`, () => {
    let n = moved(fixture(cell), cell);
    n = planAdjacentParagraph(n, "a", op("peer")).state;
    const before = captureBodyContent(n);
    n = planDelete(
      n,
      captureBlockRange(n, "a"),
      "forward",
      op("deleter"),
    ).state;
    assert.ok(order(n, cell).includes(note));
    n = undo(n, "deleter");
    assert.deepEqual(captureBodyContent(n), before);
  });
for (const cell of [false, true])
  test(`${parent(cell)} copied restored continuation keeps independent note and text`, () => {
    let n = moved(fixture(cell), cell);
    n = planAdjacentParagraph(n, "a", op("peer")).state;
    n = apply(
      n,
      op("peer", 2, {
        kind: "insert",
        at: documentView(n).gapAt(note, 0),
        text: "Notes",
      }),
    );
    n = undo(n, "mover");
    n = undo(n, "author");
    const strip = (x) =>
      JSON.parse(
        JSON.stringify(x, (k, v) =>
          k === "sourceId" || k === "continuationOf" ? undefined : v,
        ),
      );
    const body = captureBodyContent(n),
      copy = createBodyContent(body, { namespace: "retained-copy" }).state;
    assert.deepEqual(strip(captureBodyContent(copy)), strip(body));
    assert.deepEqual(leaves(copy), ["Example", "image", "Notes", "Details"]);
  });
function birthWithDisplayHold(cell) {
  let n = fixture(cell);
  const point = { block: "a", offset: 3 };
  n = planConversion(
    n,
    previewConversion(n, parent(cell), ["a"], "paragraph"),
    op("body"),
  ).state;
  n = planEnter(n, captureRange(n, point, point), op("splitter")).state;
  const view = documentView(n),
    part = view.order.find(
      (id) =>
        view
          .text(id)
          .map((a) => a.char)
          .join("") === "mple",
    );
  assert.ok(part);
  n = planConversion(
    n,
    previewConversion(n, parent(cell), [part], "code"),
    op("code"),
  ).state;
  n = planSectionMove(
    n,
    previewSectionMove(n, parent(cell), part, "down"),
    op("mover"),
  ).state;
  return planAdjacentParagraph(n, part, op("peer"), { side: "before" }).state;
}
for (const cell of [false, true])
  test(`${parent(cell)} neighbor fences survive split Undo and release on birth Undo`, () => {
    let n = birthWithDisplayHold(cell);
    assert.ok(n.creations["peer:gate:1"].displayHolds?.next);
    n = undo(n, "code");
    n = undo(n, "mover");
    n = undo(n, "splitter");
    validate(n);
    assert.ok(leaves(n).includes("mple"));
    n = undo(n, "peer");
    validate(n);
    assert.ok(leaves(n).includes("Example"));
    n = undo(n, "peer", "peer:gate:2", 3);
    validate(n);
    assert.ok(leaves(n).includes("mple"));
  });

test("Creation validation rechecks changed display fence dependencies", () => {
  const state = immutable(birthWithDisplayHold(false));
  const hold = state.creations["peer:gate:1"].displayHolds?.next;
  assert.ok(hold);
  const { family, boundary, target } = hold.inverse;
  validate(state);

  for (const sealed of [true, false]) {
    const listFamilies = structuredClone(state.listFamilies);
    const replacement = { ...state, listFamilies };
    if (!sealed) validate(replacement);
    const owner = listFamilies[family].cuts[boundary].holds.find(
      ({ id }) => id === target,
    );
    assert.ok(owner);
    owner.id = "unrelated-display-hold";
    assert.throws(
      () => validate(sealed ? immutable(replacement) : replacement),
      /Source boundary: inconsistent fence ownership/,
      sealed ? "replaced sealed family table" : "mutated unsealed family table",
    );
  }

  validate(state);
});

for (const cell of [false, true])
  for (const side of ["before", "after"])
    test(`${parent(cell)} concurrent ${side} births preserve established insertion bias`, () => {
      const s = moved(fixture(cell), cell),
        a = op(
          "peer",
          1,
          planAdjacentParagraph(s, "a", op("peer"), { side }).intent,
        ),
        b = op(
          "other",
          1,
          planAdjacentParagraph(s, "a", op("other"), { side }).intent,
        );
      let n = apply(apply(s, a), b),
        other = "other:gate:1:paragraph";
      assert.deepEqual(
        order(n, cell),
        side === "after"
          ? ["image", "a", other, note, "b"]
          : ["image", note, other, "a", "b"],
      );
      n = undo(n, "peer");
      assert.ok(order(n, cell).includes(other));
      n = undo(n, "peer", "peer:gate:2", 3);
      assert.deepEqual(
        order(n, cell),
        side === "after"
          ? ["image", "a", other, note, "b"]
          : ["image", note, other, "a", "b"],
      );
    });
for (const cell of [false, true])
  test(`${parent(cell)} birth Undo preserves peer text and split descendants in the stationary gap`, () => {
    let n = moved(fixture(cell), cell);
    n = planAdjacentParagraph(n, "a", op("peer")).state;
    n = apply(
      n,
      op("writer", 1, {
        kind: "insert",
        at: documentView(n).gapAt(note, 0),
        text: "Notes",
      }),
    );
    const point = { block: note, offset: 2 };
    n = planEnter(n, captureRange(n, point, point), op("writer", 2)).state;
    n = undo(n, "peer");
    n = undo(n, "mover");
    assert.deepEqual(leaves(n), ["Example", "image", "No", "tes", "Details"]);
    n = undo(n, "writer", "writer:gate:2", 3);
    assert.deepEqual(leaves(n), ["Example", "image", "Notes", "Details"]);
  });
test("Malformed observed gap is rejected without mutating input", () => {
  const s = moved(fixture(false), false),
    intent = planAdjacentParagraph(s, "a", op("peer")).intent,
    before = structuredClone(s);
  for (const mutate of [
    (i) => (i.containerEdge.display.after = "missing"),
    (i) => (i.containerEdge.display.next.move = "missing"),
    (i) => (i.containerEdge.display.previous.extra = true),
  ]) {
    const bad = structuredClone(intent);
    mutate(bad);
    assert.throws(() => apply(s, op("peer", 1, bad)), /Display boundary/);
    assert.deepEqual(s, before);
  }
});
