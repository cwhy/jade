// SPDX-License-Identifier: MPL-2.0
import test from "node:test";
import assert from "node:assert/strict";
import { seed } from "@cwhy/jade-core/model";
import { apply, validate } from "@cwhy/jade-core/admission";
import { documentView } from "@cwhy/jade-core/document-read";
import {
  captureBodyContent,
  createBodyContent,
} from "@cwhy/jade-core/document-content";
import { captureBlockRange } from "@cwhy/jade-core/block-selection";
import { captureRange } from "@cwhy/jade-core/selection";
import {
  previewListConversion,
  planListConversion,
} from "@cwhy/jade-core/conversion";
import {
  planDelete,
  previewCut,
  planCut,
  planCodeLanguage,
  planEnter,
} from "@cwhy/jade-core/commands";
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
const undo = (actor, seq, target) => op(actor, seq, { kind: "undo", target });
function fixture(cell = false, kind = "ordered_list") {
  const nodes = {
    doc: { id: "doc", type: "doc", live: true, children: ["list", "tail"] },
    list: {
      id: "list",
      type: kind,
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
    ...Object.fromEntries(
      ["a", "b", "c", "d", "tail"].map((id) => [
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
        children: ["list", "tail"],
      },
    });
  }
  const initial = seed(
    nodes,
    Object.fromEntries(
      ["a", "b", "c", "d", "tail"].map((id) => [id, [{ text: id }]]),
    ),
  );
  return planListConversion(
    initial,
    previewListConversion(initial, cell ? "cell" : "doc", "list", {
      items: ["two"],
    }),
    op("C", 1),
  ).state;
}
const text = (s, id) =>
  documentView(s)
    .text(id)
    .map((a) => a.char)
    .join("");
const imageHome = (s) => documentView(s).parent("image").id;
const marker = (s) => {
  const v = documentView(s);
  return v.listMarkers(v.parent("three").id).find((m) => m.id === "three");
};
const semantic = (body) =>
  JSON.stringify(body.root, (key, value) =>
    key === "sourceId" ? undefined : value,
  );
for (const cell of [false, true])
  for (const kind of ["ordered_list", "bullet_list"])
    for (const selected of ["b", "c", "both"])
      test(`${cell ? "cell" : "doc"} ${kind}: partial ${selected} removal preserves remaining item, copy and Undo`, () => {
        const s = fixture(cell, kind),
          home = imageHome(s),
          before = documentView(s),
          image = structuredClone(s.nodes.image),
          m = marker(s);
        const anchors = before.order.map((id) =>
          before.gapAt(id, before.length(id)),
        );
        let next = s,
          seq = 0;
        for (const id of selected === "both" ? ["b", "c"] : [selected]) {
          const range = captureBlockRange(next, id),
            cut = previewCut(next, range),
            h = op("A", ++seq);
          const deleted = planDelete(next, range, "forward", h),
            copied = planCut(next, cut, h);
          assert.deepEqual(deleted.intent, copied.intent);
          next = deleted.state;
          validate(next);
          assert.equal(imageHome(next), home);
          assert.deepEqual(next.nodes.image, image);
          assert.deepEqual(marker(next), m);
        }
        const survivor = selected === "b" ? "c" : selected === "c" ? "b" : null;
        if (survivor) {
          assert.equal(documentView(next).node(survivor).type, "code");
          assert.equal(text(next, survivor), survivor);
        }
        assert.throws(
          () => apply(next, undo("C", 2, "C:s:1")),
          /retired|restore/i,
        );
        const body = captureBodyContent(next),
          copy = createBodyContent(body, { namespace: "partial-copy" });
        assert.equal(semantic(captureBodyContent(copy.state)), semantic(body));
        const targets = Array.from({ length: seq }, (_, i) => `A:s:${seq - i}`);
        for (const target of targets)
          next = apply(next, undo("A", ++seq, target));
        assert.deepEqual(documentView(next).order, before.order);
        for (const a of anchors)
          assert.deepEqual(
            documentView(next).resolveGap(a),
            before.resolveGap(a),
          );
        assert.deepEqual(next.nodes.image, image);
        assert.deepEqual(captureBodyContent(next), captureBodyContent(s));
        let redone = next;
        const redoTargets =
          selected === "both" ? ["A:s:4", "A:s:3"] : ["A:s:2"];
        for (const target of redoTargets)
          redone = apply(redone, undo("A", ++seq, target));
        assert.equal(imageHome(redone), home);
        assert.deepEqual(marker(redone), m);
        if (selected === "both") {
          assert.equal(documentView(redone).node("b"), undefined);
          assert.equal(documentView(redone).node("c"), undefined);
        }
        const unconverted = apply(next, undo("C", 2, "C:s:1"));
        assert.equal(documentView(unconverted).parent("image").id, "two");
      });
for (const cell of [false, true])
  for (const first of ["delete", "peer"])
    for (const edit of ["typing", "Enter", "language"])
      test(`${cell ? "cell" : "doc"} ${edit}, ${first} first: surviving section preserves contributions and independent Undo`, () => {
        const s = fixture(cell),
          v = documentView(s),
          anchor = v.gapAt("c", 1),
          range = captureBlockRange(s, "b");
        const del = op(
          "A",
          1,
          planDelete(s, range, "forward", op("A", 1)).intent,
        );
        const intent =
          edit === "typing"
            ? { kind: "insert", at: anchor, text: "X" }
            : edit === "language"
              ? planCodeLanguage(s, "c", "python", op("B", 1)).intent
              : planEnter(
                  s,
                  captureRange(
                    s,
                    { block: "c", offset: 1 },
                    { block: "c", offset: 1 },
                  ),
                  op("B", 1),
                ).intent;
        const peer = op("B", 1, intent);
        let room = new Room(s),
          record = room.snapshot();
        for (const o of first === "delete" ? [del, peer] : [peer, del]) {
          const receipt = room.accept(o);
          assert.equal(receipt.outcome, "accepted", receipt.reason);
          record = replay(record, { op: o, receipt });
          assert.deepEqual(record, room.record);
        }
        room = new Room(null, JSON.parse(JSON.stringify(room.snapshot())));
        assert.equal(room.accept(del).outcome, "accepted");
        assert.equal(imageHome(room.record.state), cell ? "cell" : "doc");
        for (const o of [undo("A", 2, del.id), undo("B", 2, peer.id)]) {
          const r = room.accept(o);
          assert.equal(r.outcome, "accepted", r.reason);
        }
        assert.deepEqual(
          captureBodyContent(room.record.state),
          captureBodyContent(s),
        );
      });
test("Independent text entered into the required grammar paragraph survives restoration", () => {
  const s = fixture(),
    removed = planDelete(
      s,
      captureBlockRange(s, "b"),
      "forward",
      op("A", 1),
    ).state;
  const p = "A:s:1:block-replacement",
    peer = apply(
      removed,
      op("B", 1, {
        kind: "insert",
        at: documentView(removed).gapAt(p, 0),
        text: "New note",
      }),
    );
  const restored = apply(peer, undo("A", 2, "A:s:1"));
  assert.equal(text(restored, p), "New note");
  assert.equal(imageHome(restored), "doc");
  assert.equal(text(restored, "b"), "b");
  assert.equal(text(restored, "c"), "c");
});
