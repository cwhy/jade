// SPDX-License-Identifier: MPL-2.0
import test from "node:test";
import assert from "node:assert/strict";
import { seed } from "@cwhy/jade-core/model";
import { documentView } from "@cwhy/jade-core/document-read";
import { captureRange } from "@cwhy/jade-core/selection";
import { captureBlockRange } from "@cwhy/jade-core/block-selection";
import {
  planDelete,
  planTextFormat,
  planEnter,
} from "@cwhy/jade-core/commands";
import { Room } from "@cwhy/jade-collaboration/room";
import { Client } from "@cwhy/jade-collaboration/client";
const header = (c) => ({
  id: `${c.actor}:${c.stream}:${c.seq + 1}`,
  actor: c.actor,
  epoch: 1,
  modelVersion: 2,
});
for (const kind of ["typing", "format", "Enter", "join"])
  test(`Restoration-first ${kind}: blocked local Undo retains history and succeeds after restoration`, () => {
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
    const room = new Room(initial),
      peer = new Client("peer", "s", room.snapshot()),
      owner = new Client("owner", "s", room.snapshot());
    const flush = (c) => {
      for (const op of [...c.pending]) {
        const receipt = room.accept(op);
        assert.equal(receipt.outcome, "accepted", receipt.reason);
      }
      for (const c of [peer, owner]) c.receive(room.snapshot());
    };
    const r = (id, start, end = start) =>
      captureRange(
        peer.state,
        { block: id, offset: start },
        { block: id, offset: end },
      );
    const intent =
      kind === "typing"
        ? {
            kind: "insert",
            at: documentView(peer.state).gapAt("a", 2),
            text: "X",
          }
        : kind === "format"
          ? planTextFormat(peer.state, r("a", 0, 5), header(peer), {
              property: "strong",
            }).intent
          : kind === "Enter"
            ? planEnter(peer.state, r("a", 2), header(peer)).intent
            : planDelete(peer.state, r("b", 0), "backward", header(peer))
                .intent;
    peer.prepare(intent);
    flush(peer);
    const before = JSON.stringify(peer.state),
      last = owner.state.nodes.doc.children.at(-2);
    owner.prepare(
      planDelete(
        owner.state,
        captureBlockRange(owner.state, "a", last),
        "forward",
        header(owner),
      ).intent,
    );
    flush(owner);
    const saved = peer.save(),
      undo = structuredClone(peer.undoStack),
      redo = structuredClone(peer.redoStack),
      revision = room.record.state.revision;
    assert.throws(() => peer.undo(), /deleted|retired|cleared/i);
    assert.deepEqual(peer.save(), saved);
    assert.deepEqual(peer.undoStack, undo);
    assert.deepEqual(peer.redoStack, redo);
    assert.equal(room.record.state.revision, revision);
    owner.undo();
    flush(owner);
    assert.notEqual(JSON.stringify(peer.state), before); // operation history changes; content identities return.
    peer.undo();
    flush(peer);
    const v = documentView(peer.state);
    assert.deepEqual(
      v.order.map((id) =>
        v
          .text(id)
          .map((a) => a.char)
          .join(""),
      ),
      ["Alpha", "Beta", "Tail"],
    );
    assert.ok(
      v
        .text("a")
        .every(
          (a) => !a.marks?.some((m) => m === "strong" || m.type === "strong"),
        ),
    );
    peer.redo();
    flush(peer);
    assert.equal(peer.undoStack.length, 1);
  });
