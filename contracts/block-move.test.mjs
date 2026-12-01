// SPDX-License-Identifier: MPL-2.0
import test from "node:test";
import assert from "node:assert/strict";
import { seed } from "@cwhy/jade-core/model";
import { apply, validate } from "@cwhy/jade-core/admission";
import { documentView } from "@cwhy/jade-core/document-read";
import { captureBlockRange } from "@cwhy/jade-core/block-selection";
import { previewBlockMove, planBlockMove } from "@cwhy/jade-core/commands";
import {
  previewListConversion,
  planListConversion,
} from "@cwhy/jade-core/conversion";
import { Room } from "@cwhy/jade-collaboration/room";
import { replay } from "@cwhy/jade-collaboration/replay";
const op = (actor, seq, intent) => ({
  id: `${actor}:s:${seq}`,
  actor,
  stream: "s",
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
      children: ["lead", "list", "tail"],
    },
    lead: { id: "lead", type: "paragraph", live: true },
    tail: { id: "tail", type: "paragraph", live: true },
    list: {
      id: "list",
      type: "ordered_list",
      live: true,
      children: ["one", "two"],
    },
    one: {
      id: "one",
      type: "list_item",
      live: true,
      children: ["a", "image", "code"],
    },
    two: { id: "two", type: "list_item", live: true, children: ["b"] },
    a: { id: "a", type: "paragraph", live: true },
    b: { id: "b", type: "paragraph", live: true },
    code: { id: "code", type: "code", live: true, language: "python" },
    image: { id: "image", type: "image", live: true, asset: "mock.png" },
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
        children: ["lead", "list", "tail"],
      },
    });
  }
  return seed(
    nodes,
    Object.fromEntries(
      ["lead", "tail", "a", "b", "code"].map((id) => [id, [{ text: id }]]),
    ),
  );
}
for (const cell of [false, true])
  for (const [target, direction] of [
    ["one", "down"],
    ["two", "up"],
    ["list", "up"],
    ["list", "down"],
    ["lead", "down"],
    ["tail", "up"],
    ["image", "down"],
    ["code", "up"],
  ])
    test(`${cell ? "cell" : "doc"} ${target} ${direction}: nested identity, selection, receipts and Undo`, () => {
      const initial = fixture(cell),
        range = captureBlockRange(initial, target),
        preview = previewBlockMove(initial, range),
        before = structuredClone(initial),
        plan = planBlockMove(initial, range, op("mover", 1), {
          preview,
          direction,
        });
      assert.ok(plan.intent);
      const expectedOrder =
        target === "one" || target === "two"
          ? ["two", "one"]
          : target === "image" || target === "code"
            ? ["a", "code", "image"]
            : (target === "list" && direction === "up") || target === "lead"
              ? ["list", "lead", "tail"]
              : ["lead", "tail", "list"];
      assert.deepEqual(
        plan.state.nodes[preview.parent].children,
        expectedOrder,
      );
      assert.deepEqual(initial, before);
      validate(plan.state);
      assert.equal(plan.selection.anchor, range.anchor);
      assert.equal(plan.selection.parent, range.parent);
      for (const id of ["a", "b", "code", "image"]) {
        assert.equal(plan.state.nodes[id].text, initial.nodes[id].text);
        if (id === "image")
          assert.equal(plan.state.nodes[id].asset, initial.nodes[id].asset);
      }
      const room = new Room(initial),
        action = op("mover", 1, plan.intent),
        receipt = room.accept(action);
      assert.equal(receipt.outcome, "accepted", receipt.reason);
      assert.deepEqual(
        replay(new Room(initial).snapshot(), { op: action, receipt }),
        room.snapshot(),
      );
      const restarted = new Room(
        null,
        JSON.parse(JSON.stringify(room.snapshot())),
      );
      assert.deepEqual(restarted.accept(action), receipt);
      const restored = apply(
        plan.state,
        op("mover", 2, { kind: "undo", target: action.id }),
      );
      assert.deepEqual(
        restored.nodes[preview.parent].children,
        initial.nodes[preview.parent].children,
      );
    });
for (const cell of [false, true])
  test(`${cell ? "cell" : "doc"} boundary, stale order and peer typing`, () => {
    const s = fixture(cell),
      r = captureBlockRange(s, "one"),
      p = previewBlockMove(s, r);
    assert.equal(p.up, false);
    assert.equal(
      planBlockMove(s, r, op("A", 1), { preview: p, direction: "up" }).intent,
      null,
    );
    const peer = apply(
      s,
      op("B", 1, {
        kind: "insert",
        at: documentView(s).gapAt("a", 1),
        text: "!",
      }),
    );
    const moved = planBlockMove(peer, r, op("A", 1), {
      preview: p,
      direction: "down",
    });
    assert.equal(
      documentView(moved.state)
        .text("a")
        .map((a) => a.char)
        .join(""),
      "a!",
    );
    assert.throws(
      () =>
        planBlockMove(moved.state, r, op("C", 1), {
          preview: p,
          direction: "down",
        }),
      /order changed/,
    );
    assert.equal(
      previewBlockMove(s, captureBlockRange(s, "image")).up,
      false,
      "image cannot displace leading prose",
    );
  });
for (const cell of [false, true])
  test(`${cell ? "cell" : "doc"} projected selection cannot acquire its image; complete simple converted item moves`, () => {
    const s = fixture(cell),
      converted = planListConversion(
        s,
        previewListConversion(s, cell ? "cell" : "doc", "list", {
          items: ["one"],
        }),
        op("convert", 1),
      ).state;
    const section = captureBlockRange(converted, "a"),
      movedSection = planBlockMove(converted, section, op("mover", 1), {
        direction: "down",
      });
    assert.equal(movedSection.intent.kind, "sectionMove");
    assert.deepEqual(
      converted.nodes.one.children,
      movedSection.state.nodes.one.children,
    );
    assert.deepEqual(
      documentView(movedSection.state)
        .node(cell ? "cell" : "doc")
        .children.filter((id) => ["a", "image", "code"].includes(id)),
      ["image", "a", "code"],
    );
    const simple = planListConversion(
        s,
        previewListConversion(s, cell ? "cell" : "doc", "list", {
          items: ["two"],
        }),
        op("convert", 1),
      ).state,
      r = captureBlockRange(simple, "b");
    const moved = planBlockMove(simple, r, op("mover", 1), { direction: "up" });
    assert.equal(documentView(moved.state).node("b").type, "code");
    assert.deepEqual(moved.state.nodes.list.children, ["two", "one"]);
  });
