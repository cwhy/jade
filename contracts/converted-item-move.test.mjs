// SPDX-License-Identifier: MPL-2.0
// Run from an installed package consumer. A whole original item must carry its
// converted sections and media together without acquiring neighboring content.
import test from "node:test";
import assert from "node:assert/strict";
import { seed } from "@cwhy/jade-core/model";
import { apply, validate } from "@cwhy/jade-core/admission";
import { documentView } from "@cwhy/jade-core/document-read";
import {
  previewListConversion,
  planListConversion,
  previewConversion,
  planConversion,
} from "@cwhy/jade-core/conversion";
import { captureBlockRange } from "@cwhy/jade-core/block-selection";
import { planDelete, planAdjacentParagraph } from "@cwhy/jade-core/commands";
import {
  captureBodyContent,
  createBodyContent,
} from "@cwhy/jade-core/document-content";
import { Room } from "@cwhy/jade-collaboration/room";
import { replay } from "@cwhy/jade-collaboration/replay";
const op = (actor, seq, intent) => ({
  id: `${actor}:movegate:${seq}`,
  actor,
  stream: "movegate",
  seq,
  epoch: 1,
  intent,
});
function fixture(cell) {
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
      ].map(([id, text]) => [id, [{ text }]]),
    ),
  );
  return planListConversion(
    s,
    previewListConversion(s, cell ? "cell" : "doc", "list", { items: ["two"] }),
    op("author", 1),
  ).state;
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
  for (const destination of ["list", "destination"])
    test(`${cell ? "cell" : "doc"} active converted item moves to ${destination}; Undo and copy`, () => {
      const s = fixture(cell),
        v = documentView(s),
        before = captureBodyContent(s),
        anchors = ["b", "c"].map((id) => v.gapAt(id, 1));
      const snapshot = structuredClone(s);
      let moved;
      try {
        moved = apply(
          s,
          op("mover", 1, {
            kind: "batch",
            intents: [
              {
                kind: "treePlace",
                node: "two",
                from: "list",
                parent: destination,
                before: null,
                expected: s.nodes.two.placement ?? null,
              },
            ],
          }),
        );
      } finally {
        assert.deepEqual(
          s,
          snapshot,
          "failed or successful admission must not mutate input",
        );
      }
      validate(moved);
      assert.deepEqual(
        texts(moved),
        destination === "list"
          ? ["Setup", "Verify", "Example", "Details", "Target"]
          : ["Setup", "Verify", "Target", "Example", "Details"],
      );
      const mv = documentView(moved);
      assert.equal(mv.node("b").type, "code");
      assert.equal(mv.node("c").type, "code");
      assert.deepEqual(moved.nodes.image, s.nodes.image);
      assert.equal(mv.parent("image").id, cell ? "cell" : "doc");
      const copy = createBodyContent(captureBodyContent(moved), {
        namespace: "moved-copy",
      });
      assert.deepEqual(texts(copy.state), texts(moved));
      const restored = apply(
        moved,
        op("mover", 2, { kind: "undo", target: "mover:movegate:1" }),
      );
      assert.deepEqual(captureBodyContent(restored), before);
      for (const a of anchors)
        assert.deepEqual(documentView(restored).resolveGap(a), v.resolveGap(a));
    });

for (const cell of [false, true])
  for (const scenario of [
    "conversion-undo",
    "body-then-move-undo",
    "partial-delete",
    "peer-text",
  ])
    test(`${cell ? "cell" : "doc"} moved conversion ${scenario}`, () => {
      const initial = fixture(cell),
        move = op("mover", 1, {
          kind: "batch",
          intents: [
            {
              kind: "treePlace",
              node: "two",
              from: "list",
              parent: "destination",
              before: null,
              expected: null,
            },
          ],
        }),
        before = structuredClone(initial.nodes.doc.textConversions);
      let s = initial;
      if (scenario === "partial-delete")
        s = planDelete(
          s,
          captureBlockRange(s, "b"),
          "forward",
          op("deleter", 1),
        ).state;
      s = apply(s, move);
      assert.deepEqual(
        s.nodes.doc.textConversions,
        before,
        "move must not rewrite recorded conversion",
      );
      if (scenario === "conversion-undo") {
        s = apply(
          s,
          op("author", 2, { kind: "undo", target: "author:movegate:1" }),
        );
        assert.equal(documentView(s).parent("image").id, "two");
        assert.equal(documentView(s).node("b").type, "paragraph");
        s = apply(
          s,
          op("author", 3, { kind: "undo", target: "author:movegate:2" }),
        );
        assert.equal(documentView(s).node("b").type, "code");
      } else if (scenario === "body-then-move-undo") {
        s = planConversion(
          s,
          previewConversion(s, cell ? "cell" : "doc", ["b"], "paragraph"),
          op("styler", 1),
        ).state;
        s = apply(s, op("mover", 2, { kind: "undo", target: move.id }));
        assert.equal(documentView(s).node("b").type, "paragraph");
        assert.equal(documentView(s).node("c").type, "code");
        s = apply(
          s,
          op("styler", 2, { kind: "undo", target: "styler:movegate:1" }),
        );
        assert.equal(documentView(s).node("b").type, "code");
      } else if (scenario === "partial-delete") {
        assert.equal(documentView(s).parent("image").id, cell ? "cell" : "doc");
        assert.equal(documentView(s).node("c").type, "code");
        s = apply(
          s,
          op("deleter", 2, { kind: "undo", target: "deleter:movegate:1" }),
        );
        assert.equal(documentView(s).node("b").type, "code");
      } else {
        s = apply(
          s,
          op("peer", 1, {
            kind: "insert",
            at: documentView(initial).gapAt("c", 3),
            text: "X",
          }),
        );
        s = apply(s, op("mover", 2, { kind: "undo", target: move.id }));
        assert.ok(texts(s).includes("DetXails"));
      }
      validate(s);
    });

for (const cell of [false, true])
  for (const birthAfter of [false, true])
    test(`${cell ? "cell" : "doc"} independent paragraph birth after move=${birthAfter}`, () => {
      let s = fixture(cell);
      const move = op("mover", 1, {
        kind: "batch",
        intents: [
          {
            kind: "treePlace",
            node: "two",
            from: "list",
            parent: "destination",
            before: null,
            expected: null,
          },
        ],
      });
      if (birthAfter) s = apply(s, move);
      const birth = planAdjacentParagraph(s, "b", op("peer", 1));
      s = birth.state;
      if (!birthAfter) s = apply(s, move);
      s = apply(
        s,
        op("peer", 2, {
          kind: "insert",
          at: documentView(s).gapAt("peer:movegate:1:paragraph", 0),
          text: "Notes",
        }),
      );
      assert.deepEqual(
        texts(s),
        birthAfter
          ? ["Setup", "Verify", "Target", "Example", "Notes", "Details"]
          : ["Setup", "Notes", "Verify", "Target", "Example", "Details"],
      );
      s = apply(s, op("mover", 2, { kind: "undo", target: move.id }));
      assert.deepEqual(
        texts(s),
        birthAfter
          ? ["Setup", "Example", "Details", "Verify", "Target", "Notes"]
          : ["Setup", "Example", "Notes", "Details", "Verify", "Target"],
      );
    });

for (const cell of [false, true])
  for (const first of ["move", "peer"])
    test(`${cell ? "cell" : "doc"} ${first} first; durable receipt, replay, reload and owned Undo`, () => {
      const s = fixture(cell),
        room = new Room(s),
        start = room.snapshot();
      let replayed = start;
      const accept = (operation) => {
        const receipt = room.accept(operation);
        assert.equal(receipt.outcome, "accepted", receipt.reason);
        replayed = replay(replayed, { op: operation, receipt });
        assert.deepEqual(replayed, room.snapshot());
        assert.deepEqual(room.accept(operation), receipt);
        return receipt;
      };
      const move = op("mover", 1, {
          kind: "batch",
          intents: [
            {
              kind: "treePlace",
              node: "two",
              from: "list",
              parent: "destination",
              before: null,
              expected: null,
            },
          ],
        }),
        peer = op("peer", 1, {
          kind: "insert",
          at: documentView(s).gapAt("c", 3),
          text: "X",
        });
      for (const action of first === "move" ? [move, peer] : [peer, move])
        accept(action);
      const restarted = new Room(
        null,
        JSON.parse(JSON.stringify(room.snapshot())),
      );
      assert.deepEqual(texts(restarted.snapshot().state), [
        "Setup",
        "Verify",
        "Target",
        "Example",
        "DetXails",
      ]);
      assert.deepEqual(restarted.accept(move), room.accept(move));
      accept(op("mover", 2, { kind: "undo", target: move.id }));
      assert.deepEqual(texts(room.snapshot().state), [
        "Setup",
        "Example",
        "DetXails",
        "Verify",
        "Target",
      ]);
      accept(op("peer", 2, { kind: "undo", target: peer.id }));
      assert.deepEqual(texts(room.snapshot().state), texts(s));
    });
for (const cell of [false, true])
  test(`${cell ? "cell" : "doc"} stale conversion preview cannot follow a moved item`, () => {
    const s = fixture(cell),
      preview = previewConversion(s, cell ? "cell" : "doc", ["b"], "paragraph");
    const moved = apply(
      s,
      op("mover", 1, {
        kind: "batch",
        intents: [
          {
            kind: "treePlace",
            node: "two",
            from: "list",
            parent: "destination",
            before: null,
            expected: null,
          },
        ],
      }),
    );
    const before = structuredClone(moved);
    assert.throws(
      () => planConversion(moved, preview, op("styler", 1)),
      /moved|scope|owner|source/i,
    );
    assert.deepEqual(moved, before);
  });
