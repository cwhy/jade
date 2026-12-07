// SPDX-License-Identifier: MPL-2.0
import { concatPieces } from "../text/pieces.js";
import { mapNonEmpty } from "../collections/non-empty.js";
import type { BlockId, ReplicaId, Replica, Piece } from "../types/text.js";
import type { DocumentTopologyNode, TextNode } from "../types/document.js";
import type { TextPoint } from "../types/selection.js";
import type { NonEmpty } from "../types/content.js";
export interface PartitionTextRead {
  readonly replicas: Readonly<
    Record<string, Pick<Replica, "length" | "pieces">>
  >;
  readonly boundaries: Readonly<Record<string, TextPoint>>;
}
type SourceTextNode = TextNode & { readonly text: ReplicaId };
export interface PartitionTextIndex {
  readonly nodes: NonEmpty<SourceTextNode>;
  readonly total: number;
  has(block: BlockId): boolean;
  absolute(marker: string): number;
  position(point: TextPoint): number;
  pieces(): readonly Piece[];
}
function hasText(node: DocumentTopologyNode): node is SourceTextNode {
  return node.text !== undefined;
}
// Invocation-local offsets for the pre-repartition layout. Marker and replica
// reads stay live because remembering a cut may replace those storage tables.
// Discard the index after repartition; it is not a retained document cache.
export function indexPartitionText(
  state: PartitionTextRead,
  blocks: NonEmpty<BlockId>,
  node: (id: BlockId) => DocumentTopologyNode,
  fail: (message: string) => Error,
  lineageError: string,
): PartitionTextIndex {
  const replica = (id: ReplicaId) => {
    const r = state.replicas[id];
    if (!r) throw fail("Partition text replica is unavailable");
    return r;
  };
  const nodes = mapNonEmpty(blocks, (id) => {
    const n = node(id);
    if (!hasText(n)) throw fail("Partition text replica is unavailable");
    return n;
  });
  const bases = new Map<BlockId, number>();
  let total = 0;
  for (const n of nodes) {
    bases.set(n.id, total);
    total += replica(n.text).length;
  }
  const position = (point: TextPoint) => {
    const base = bases.get(point.block);
    if (base === undefined) throw fail(lineageError);
    return base + point.offset;
  };
  return {
    nodes,
    total,
    has: (block) => bases.has(block),
    position,
    absolute(marker) {
      const m = state.boundaries[marker];
      if (!m) throw fail(lineageError);
      return position(m);
    },
    pieces: () => concatPieces(...nodes.map((n) => replica(n.text).pieces)),
  };
}
