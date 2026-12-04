// SPDX-License-Identifier: MPL-2.0
// Installed-package contracts for independently placed converted sections.
import test from "node:test";
import assert from "node:assert/strict";
import { upgradeStorage, STORAGE_CODEC } from "@cwhy/jade-core/storage";
import { seed } from "@cwhy/jade-core/model";
import { apply, validate } from "@cwhy/jade-core/admission";
import { documentView } from "@cwhy/jade-core/document-read";
import {
  previewListConversion,
  planListConversion,
} from "@cwhy/jade-core/conversion";
import {
  captureBodyContent,
  createBodyContent,
} from "@cwhy/jade-core/document-content";
import {
  previewSectionMove,
  planSectionMove,
  planEnter,
  planDelete,
  planAdjacentParagraph,
  planCodeLanguage,
  previewBlockMove,
  planBlockMove,
} from "@cwhy/jade-core/commands";
import { captureRange } from "@cwhy/jade-core/selection";
import { Room } from "@cwhy/jade-collaboration/room";
import { replay } from "@cwhy/jade-collaboration/replay";
import { captureBlockRange } from "@cwhy/jade-core/block-selection";
const op = (actor, seq, intent) => ({
  id: `${actor}:movegate:${seq}`,
  actor,
  stream: "movegate",
  seq,
  epoch: 1,
  intent,
});
function fixture(cell, converted = true) {
  const nodes = {
    doc: {
      id: "doc",
      type: "doc",
      live: true,
      children: ["list", "destination"],
    },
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
      children: ["b", "image", "c"],
    },
    three: { id: "three", type: "list_item", live: true, children: ["d"] },
    image: { id: "image", type: "image", live: true, asset: "mock.png" },
    destination: {
      id: "destination",
      type: "ordered_list",
      live: true,
      children: ["target"],
    },
    target: { id: "target", type: "list_item", live: true, children: ["t"] },
    ...Object.fromEntries(
      ["a", "b", "c", "d", "t"].map((id) => [
        id,
        { id, type: "paragraph", live: true },
      ]),
    ),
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
        children: ["list", "destination"],
      },
    });
  }
  const s = seed(
    nodes,
    Object.fromEntries(
      [
        ["a", "Setup"],
        ["b", "Example"],
        ["c", "Details"],
        ["d", "Verify"],
        ["t", "Target"],
      ].map(([id, text]) => [
        id,
        [{ text, marks: id === "b" ? ["strong"] : [] }],
      ]),
    ),
  );
  return converted
    ? planListConversion(
        s,
        previewListConversion(s, cell ? "cell" : "doc", "list", {
          items: ["two"],
        }),
        op("author", 1),
        { confirmLoss: true },
      ).state
    : s;
}
const texts = (s) => {
  const v = documentView(s);
  return v.order.map((id) =>
    v
      .text(id)
      .map((a) => a.char)
      .join(""),
  );
};

for (const cell of [false, true])
  for (const direction of ["up", "down"])
    test(`${cell ? "cell" : "doc"} section ${direction}, conversion Undo retains outside Body until move Undo`, () => {
      const s = fixture(cell),
        parent = cell ? "cell" : "doc",
        block = direction === "down" ? "b" : "c",
        v = documentView(s),
        anchors = ["b", "c"].map((id) => v.gapAt(id, 2)),
        snapshot = structuredClone(s);
      const preview = previewSectionMove(s, parent, block, direction),
        moved = planSectionMove(s, preview, op("mover", 1)).state;
      assert.deepEqual(s, snapshot);
      validate(moved);
      assert.deepEqual(
        documentView(moved)
          .node(parent)
          .children.filter((id) => ["b", "c", "image"].includes(id)),
        direction === "down" ? ["image", "b", "c"] : ["b", "c", "image"],
      );
      assert.deepEqual(
        moved.nodes.doc.textConversions,
        s.nodes.doc.textConversions,
      );
      assert.deepEqual(moved.nodes.two.children, s.nodes.two.children);
      const unconverted = apply(
        moved,
        op("author", 2, { kind: "undo", target: "author:movegate:1" }),
      );
      for (const id of ["b", "c"]) {
        assert.equal(documentView(unconverted).node(id).type, "paragraph");
        assert.equal(documentView(unconverted).parent(id).id, parent);
      }
      assert.equal(documentView(unconverted).parent("image").id, parent);
      assert.deepEqual(
        documentView(unconverted)
          .node(parent)
          .children.filter((id) => ["b", "c", "image"].includes(id)),
        direction === "down" ? ["image", "b", "c"] : ["b", "c", "image"],
      );
      const restored = apply(
        unconverted,
        op("mover", 2, { kind: "undo", target: "mover:movegate:1" }),
      );
      assert.equal(documentView(restored).parent("b").id, "two");
      assert.deepEqual(restored.nodes.two.children, ["b", "image", "c"]);
      for (const a of anchors)
        assert.deepEqual(documentView(restored).resolveGap(a), v.resolveGap(a));
      const redone = apply(
        restored,
        op("mover", 3, { kind: "undo", target: "mover:movegate:2" }),
      );
      assert.equal(documentView(redone).parent("image").id, parent);
    });
for (const cell of [false, true])
  for (const first of ["move", "peer"])
    test(`${cell ? "cell" : "doc"} offline Enter and section move: ${first} first`, () => {
      const s = fixture(cell),
        at = { block: "b", offset: 3 },
        peer = op(
          "peer",
          1,
          planEnter(s, captureRange(s, at, at), op("peer", 1)).intent,
        ),
        move = op(
          "mover",
          1,
          previewSectionMove(s, cell ? "cell" : "doc", "b", "down").intent,
        );
      let next = s;
      for (const action of first === "move" ? [move, peer] : [peer, move])
        next = apply(next, action);
      validate(next);
      assert.equal(
        texts(next).find((t) => t.includes("Exa")),
        "Exa\nmple",
      );
      next = apply(
        next,
        op("author", 2, { kind: "undo", target: "author:movegate:1" }),
      );
      next = apply(
        next,
        op("mover", 2, { kind: "undo", target: "mover:movegate:1" }),
      );
      next = apply(
        next,
        op("peer", 2, { kind: "undo", target: "peer:movegate:1" }),
      );
      assert.equal(
        texts(next).find((t) => t.includes("Example")),
        "Example",
      );
    });

for (const cell of [false, true])
  for (const first of ["move", "peer"])
    test(`${cell ? "cell" : "doc"} Enter authored before conversion, ${first} first`, () => {
      const raw = fixture(cell, false),
        s = fixture(cell),
        at = { block: "b", offset: 3 };
      const peer = op(
          "peer",
          1,
          planEnter(raw, captureRange(raw, at, at), op("peer", 1)).intent,
        ),
        move = op(
          "mover",
          1,
          previewSectionMove(s, cell ? "cell" : "doc", "b", "down").intent,
        );
      let next = s;
      for (const action of first === "move" ? [move, peer] : [peer, move])
        next = apply(next, action);
      validate(next);
      assert.ok(texts(next).includes("Exa\nmple"));
      next = apply(
        next,
        op("author", 2, { kind: "undo", target: "author:movegate:1" }),
      );
      assert.equal(
        documentView(next).parent("image").id,
        cell ? "cell" : "doc",
      );
      next = apply(
        next,
        op("mover", 2, { kind: "undo", target: "mover:movegate:1" }),
      );
      next = apply(
        next,
        op("peer", 2, { kind: "undo", target: "peer:movegate:1" }),
      );
      assert.deepEqual(texts(next), texts(raw));
    });

for (const cell of [false, true])
  test(`${cell ? "cell" : "doc"} serialized room, duplicate delivery, replay and portable copy`, () => {
    const s = fixture(cell),
      raw = fixture(cell, false),
      room = new Room(raw),
      move = op(
        "mover",
        1,
        previewSectionMove(s, cell ? "cell" : "doc", "b", "down").intent,
      );
    let record = room.snapshot();
    for (const action of [
      op(
        "author",
        1,
        previewListConversion(raw, cell ? "cell" : "doc", "list", {
          items: ["two"],
        }).intent,
      ),
      move,
      op("author", 2, { kind: "undo", target: "author:movegate:1" }),
    ]) {
      const receipt = room.accept(action);
      assert.equal(receipt.outcome, "accepted", receipt.reason);
      record = replay(record, { op: action, receipt });
      assert.deepEqual(record, room.snapshot());
    }
    const reloaded = new Room(
      null,
      JSON.parse(JSON.stringify(room.snapshot())),
    );
    assert.deepEqual(reloaded.accept(move), room.accept(move));
    assert.deepEqual(
      captureBodyContent(reloaded.snapshot().state),
      captureBodyContent(room.snapshot().state),
    );
    const copied = createBodyContent(
      captureBodyContent(reloaded.snapshot().state),
      { namespace: "section-copy" },
    );
    assert.deepEqual(texts(copied.state), texts(reloaded.snapshot().state));
  });
for (const cell of [false, true])
  for (const target of ["b", "image", "two"])
    test(`${cell ? "cell" : "doc"} deletion of ${target} suspends placement, restoration-first Undo`, () => {
      const s = fixture(cell),
        moved = planSectionMove(
          s,
          previewSectionMove(s, cell ? "cell" : "doc", "b", "down"),
          op("mover", 1),
        ).state;
      const deleted = planDelete(
        moved,
        captureBlockRange(moved, target),
        "forward",
        op("deleter", 1),
      ).state;
      validate(deleted);
      assert.throws(
        () =>
          apply(
            deleted,
            op("mover", 2, { kind: "undo", target: "mover:movegate:1" }),
          ),
        /Restore|retired|deleted/,
      );
      const restored = apply(
        deleted,
        op("deleter", 2, { kind: "undo", target: "deleter:movegate:1" }),
      );
      assert.deepEqual(captureBodyContent(restored), captureBodyContent(moved));
    });

for (const cell of [false, true])
  test(`${cell ? "cell" : "doc"} independent Notes is an anchor, never acquired by the moved section`, () => {
    let s = fixture(cell),
      parent = cell ? "cell" : "doc";
    s = planAdjacentParagraph(s, "b", op("peer", 1)).state;
    s = apply(
      s,
      op("peer", 2, {
        kind: "insert",
        at: documentView(s).gapAt("peer:movegate:1:paragraph", 0),
        text: "Notes",
      }),
    );
    const moved = planSectionMove(
      s,
      previewSectionMove(s, parent, "b", "down"),
      op("mover", 1),
    ).state;
    assert.deepEqual(texts(moved), [
      "Setup",
      "Notes",
      "Example",
      "Details",
      "Verify",
      "Target",
    ]);
    const unconverted = apply(
      moved,
      op("author", 2, { kind: "undo", target: "author:movegate:1" }),
    );
    assert.equal(
      documentView(unconverted).parent("peer:movegate:1:paragraph").id,
      parent,
    );
    assert.deepEqual(texts(unconverted), texts(moved));
    const restored = apply(
      unconverted,
      op("mover", 2, { kind: "undo", target: "mover:movegate:1" }),
    );
    assert.equal(
      documentView(restored).parent("peer:movegate:1:paragraph").id,
      parent,
    );
    assert.deepEqual(texts(restored), [
      "Setup",
      "Example",
      "Notes",
      "Details",
      "Verify",
      "Target",
    ]);
  });
for (const cell of [false, true])
  test(`${cell ? "cell" : "doc"} latest movement survives earlier owner's Undo`, () => {
    const s = fixture(cell),
      p = cell ? "cell" : "doc",
      a = planSectionMove(
        s,
        previewSectionMove(s, p, "b", "down"),
        op("A", 1),
      ).state,
      b = planSectionMove(
        a,
        previewSectionMove(a, p, "b", "down"),
        op("B", 1),
      ).state;
    const undone = apply(
      b,
      op("A", 2, { kind: "undo", target: "A:movegate:1" }),
    );
    assert.deepEqual(
      documentView(undone)
        .node(p)
        .children.filter((id) => ["b", "c", "image"].includes(id)),
      ["image", "c", "b"],
    );
    const original = apply(
      undone,
      op("B", 2, { kind: "undo", target: "B:movegate:1" }),
    );
    assert.deepEqual(captureBodyContent(original), captureBodyContent(s));
  });
for (const cell of [false, true])
  test(`${cell ? "cell" : "doc"} stale menu rejects structural reorder; peer text remains admissible`, () => {
    const s = fixture(cell),
      preview = previewSectionMove(s, cell ? "cell" : "doc", "b", "down"),
      moved = planSectionMove(s, preview, op("A", 1)).state;
    assert.throws(
      () => planSectionMove(moved, preview, op("B", 1)),
      /order changed/,
    );
    const peer = apply(
      s,
      op("peer", 1, {
        kind: "insert",
        at: documentView(s).gapAt("b", 2),
        text: "X",
      }),
    );
    assert.ok(
      texts(planSectionMove(peer, preview, op("A", 1)).state).includes(
        "ExXample",
      ),
    );
  });
test("Public section movement rejects private toggles and unknown capture fields", () => {
  const s = fixture(false),
    before = structuredClone(s),
    intent = previewSectionMove(s, "doc", "b", "down").intent;
  assert.throws(
    () => apply(s, op("A", 1, { ...intent, extra: true })),
    /invalid movement/,
  );
  assert.throws(
    () =>
      apply(
        s,
        op("A", 1, {
          kind: "sectionMoveActive",
          target: "arbitrary",
          active: true,
        }),
      ),
    /Admission: unsupported public operation/,
  );
  assert.deepEqual(s, before);
});

for (const cell of [false, true])
  test(`${cell ? "cell" : "doc"} menu command, language, marks, copy and repeated independent Undo`, () => {
    let s = fixture(cell);
    s = planCodeLanguage(s, "b", "python", op("language", 1)).state;
    const range = captureBlockRange(s, "b"),
      p = previewBlockMove(s, range),
      moved = planBlockMove(s, range, op("mover", 1), {
        preview: p,
        direction: "down",
      }).state;
    assert.equal(documentView(moved).node("b").language, "python");
    const strip = (v) =>
      JSON.parse(
        JSON.stringify(v, (k, v) => (k === "sourceId" ? undefined : v)),
      );
    const body = captureBodyContent(moved),
      copy = createBodyContent(body, { namespace: "exact-copy" }).state;
    assert.deepEqual(strip(captureBodyContent(copy)), strip(body));
    let current = moved;
    for (let i = 0; i < 3; i++) {
      current = apply(
        current,
        op("mover", 2 + i * 2, {
          kind: "undo",
          target: `mover:movegate:${1 + i * 2}`,
        }),
      );
      assert.deepEqual(captureBodyContent(current), captureBodyContent(s));
      current = apply(
        current,
        op("mover", 3 + i * 2, {
          kind: "undo",
          target: `mover:movegate:${2 + i * 2}`,
        }),
      );
      assert.deepEqual(captureBodyContent(current), body);
    }
    current = apply(
      current,
      op("author", 2, { kind: "undo", target: "author:movegate:1" }),
    );
    assert.equal(documentView(current).node("b").type, "paragraph");
    assert.ok(
      documentView(current)
        .text("b")
        .every((a) => a.marks.includes("strong")),
    );
  });
test("previous storage record loads without inventing moves or changing source", () => {
  const current = fixture(false),
    old = structuredClone(current);
  old.storageCodec = 63;
  const before = structuredClone(old),
    loaded = upgradeStorage(old);
  assert.equal(loaded.storageCodec, STORAGE_CODEC);
  assert.deepEqual(old, before);
  assert.deepEqual(captureBodyContent(loaded), captureBodyContent(current));
  assert.equal(loaded.nodes.doc.sectionMoves, undefined);
});
for (const cell of [false, true])
  test(`${cell ? "cell" : "doc"} menu can move a section after older offline Enter`, () => {
    const raw = fixture(cell, false),
      at = { block: "b", offset: 3 };
    const split = op(
      "peer",
      1,
      planEnter(raw, captureRange(raw, at, at), op("peer", 1)).intent,
    );
    const s = apply(fixture(cell), split),
      range = captureBlockRange(s, "b");
    const next = planBlockMove(s, range, op("mover", 1), {
      direction: "down",
    }).state;
    assert.deepEqual(
      documentView(next)
        .node(cell ? "cell" : "doc")
        .children.filter((id) => ["b", "image", "c"].includes(id)),
      ["image", "b", "c"],
    );
    assert.ok(texts(next).includes("Exa\nmple"));
  });
