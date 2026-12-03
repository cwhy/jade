// SPDX-License-Identifier: MPL-2.0
import test from "node:test";
import assert from "node:assert/strict";
import {
  internAtoms,
  readPieces,
  createReplica,
  spliceReplica,
  slicePieces,
  identities,
} from "../packages/document-core/src/text/pieces.js";
import { characterAddress } from "../packages/document-core/src/text/identity.js";
import {
  compactIdentities,
  validateIdentitySpans,
} from "../packages/document-core/src/text/identity-spans.js";
import { locations } from "../packages/document-core/src/text/locations.js";
import {
  immutable as internalFreeze,
  isImmutable as internalSealed,
} from "../packages/document-core/src/model/immutable.js";
import { immutable, isImmutable } from "@cwhy/jade-core/immutability";
import {
  validateFragment,
  marks,
  htmlText,
  literalFragment,
  plainFragment,
  plainText,
} from "@cwhy/jade-core/fragment";

test("piece edits preserve a flat Unicode/opaque-mark oracle and immutable predecessors through reload", () => {
  let random = 57321;
  const next = (n) =>
    (random = (Math.imul(random, 1664525) + 1013904223) >>> 0) % n;
  let runs = {},
    replica = createReplica("replica", "paragraph", [], "seed"),
    oracle = [];
  const chars = ["a", "中", "😀", "\u0301", "\u200d", "\n"];
  for (let round = 0; round < 300; round++) {
    const atoms = Array.from({ length: 1 + next(5) }, (_, i) => ({
      id: `run:${round}:${i}`,
      char: chars[next(chars.length)],
      // The text store must not silently normalize legacy/opaque mark payloads.
      marks: i % 2 ? ["strong", { type: "highlight", color: "#fff0a8" }] : [],
    }));
    const inserted = internAtoms(runs, atoms),
      from = next(oracle.length + 1),
      remove = next(oracle.length - from + 1);
    const before = JSON.stringify(replica);
    immutable(replica);
    const changed = spliceReplica(replica, from, remove, inserted);
    assert.equal(JSON.stringify(replica), before);
    oracle.splice(from, remove, ...atoms);
    replica = changed;
    assert.deepEqual(readPieces(runs, replica.pieces), oracle);
    assert.deepEqual(
      [...identities(replica.pieces)],
      oracle.map((a) => a.id),
    );
    assert.deepEqual(
      [...identities(replica.pieces, true)],
      oracle.map((a) => a.id).reverse(),
    );
    assert.equal(replica.length, oracle.length);
    if (round % 13 === 0)
      ({ runs, replica } = JSON.parse(JSON.stringify({ runs, replica })));
  }
  const existing = oracle[0],
    bytes = JSON.stringify(runs);
  assert.throws(
    () => internAtoms(runs, [{ ...existing, char: "changed" }]),
    /identity reused/,
  );
  assert.equal(JSON.stringify(runs), bytes);
});

test("identity compaction, ownership lookup and split boundaries use the same backing identity", () => {
  const atoms = Array.from({ length: 80 }, (_, i) => ({
    id: `source:run:${i}`,
    char: "文",
    marks: [],
  }));
  const runs = {},
    pieces = internAtoms(runs, atoms),
    compact = compactIdentities(atoms.map((a) => a.id));
  assert.ok(compact.idSpans);
  validateIdentitySpans({ runs }, compact.idSpans, { unique: true });
  assert.deepEqual(
    [...identities(compact.idSpans)],
    atoms.map((a) => a.id),
  );
  assert.throws(
    () =>
      validateIdentitySpans(
        { runs },
        [...compact.idSpans, compact.idSpans[0]],
        { unique: true },
      ),
    /Repeated/,
  );
  for (const bad of [
    null,
    [{}],
    [{ run: "source:run", from: -1, length: 1 }],
    [{ run: "source:run", from: 79, length: 2 }],
  ])
    assert.throws(() => validateIdentitySpans({ runs }, bad));
  const state = {
    runs,
    nodes: {
      left: { id: "left", live: true, text: "l" },
      right: { id: "right", live: true, text: "r" },
    },
    replicas: {
      l: createReplica("l", "left", slicePieces(pieces, 0, 30), "split"),
      r: createReplica("r", "right", slicePieces(pieces, 30), "split"),
    },
  };
  const index = locations(immutable(state));
  assert.equal(index, locations(state));
  assert.deepEqual(index.get("source:run:30"), {
    block: "right",
    offset: 0,
    atom: atoms[30],
  });
  assert.equal(index.get("source:run:29").block, "left");
  for (const id of [
    null,
    1,
    "",
    ":0",
    "source:run:01",
    "source:run:-1",
    "source:run:1.0",
    "source:run:9007199254740992",
  ]) {
    assert.equal(characterAddress(id), undefined);
    assert.equal(index.get(id), undefined);
  }
  const conflicting = structuredClone(state);
  conflicting.replicas.r.pieces = pieces;
  assert.throws(() => locations(conflicting), /two live owners/);
});

test("source bridges and the public export share one immutable certificate authority", () => {
  assert.equal(immutable, internalFreeze);
  assert.equal(isImmutable, internalSealed);
  const nested = immutable({ items: [{ value: "same" }] });
  assert.equal(internalSealed(nested.items[0]), true);
  assert.equal(isImmutable(Object.freeze({ nested: {} })), false);
  assert.throws(() => {
    nested.items[0].value = "changed";
  }, TypeError);
});

test("normalized fragment marks retain literal/code boundaries and reject untrusted attributes", () => {
  const fragment = validateFragment({
    version: 1,
    blocks: [
      {
        type: "code",
        content: [
          {
            text: "<中文>\r\n😀",
            marks: [
              "strong",
              { type: "link", attrs: { href: 'https://example.com/?a="x"' } },
            ],
          },
        ],
      },
    ],
  });
  assert.equal(plainText(fragment), "<中文>\n😀");
  assert.equal(
    htmlText(fragment),
    '<pre><a href="https://example.com/?a=&quot;x&quot;"><strong>&lt;中文&gt;<br>😀</strong></a></pre>',
  );
  assert.equal(literalFragment("a\nb").blocks.length, 1);
  assert.equal(plainFragment("a\nb").blocks.length, 2);
  for (const input of [
    null,
    ["unknown"],
    [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
    [{ type: "color", attrs: { color: "url(secret)" } }],
  ])
    assert.throws(() => marks(input));
  assert.throws(() => validateFragment({ version: 1, blocks: [null] }));
});

test("a shallow frozen root cannot certify a mutable ownership index", () => {
  const runs = {},
    pieces = internAtoms(runs, [{ id: "source:0", char: "x", marks: [] }]);
  const state = Object.freeze({
    runs,
    nodes: { p: { id: "p", live: true, text: "replica" } },
    replicas: { replica: createReplica("replica", "p", pieces, "seed") },
  });
  assert.equal(locations(state).get("source:0").block, "p");
  state.nodes.p.live = false;
  assert.equal(locations(state).get("source:0"), undefined);
});
