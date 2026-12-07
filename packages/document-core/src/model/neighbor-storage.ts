// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
// Private, lossless storage for Undo placement witnesses. Chunks are immutable;
// retired node IDs remain valid witnesses and are never pruned here.
export interface NeighborChunkRead {
  readonly neighborChunks?: Readonly<Record<string, unknown>> | undefined;
}
export interface DecodedNeighbours {
  // Shape decoding does not certify node identities; admission owns that check.
  readonly preceding: readonly unknown[];
  readonly following: readonly unknown[];
}
export interface AuthoredNeighbours {
  readonly version?: never;
  readonly preceding: readonly BlockId[];
  readonly following: readonly BlockId[];
}
export interface StoredNeighbours {
  readonly version: 1;
  readonly preceding: readonly string[];
  readonly following: readonly string[];
}
type ChunkWrite = (
  field: "neighborChunks",
) => Record<string, readonly BlockId[]>;
const CHUNK_SIZE = 64;
const invalid = () => Error("Invalid separated paragraph neighbours");
const array: (value: unknown) => value is readonly unknown[] = Array.isArray;
function hasNeighbours(
  value: unknown,
): value is DecodedNeighbours & Record<string, unknown> {
  return (
    !!value &&
    typeof value === "object" &&
    !Object.keys(value).some(
      (k) => !["version", "preceding", "following"].includes(k),
    ) &&
    "preceding" in value &&
    array(value.preceding) &&
    "following" in value &&
    array(value.following)
  );
}
export function readNeighbours(
  state: NeighborChunkRead,
  value: unknown,
): DecodedNeighbours {
  if (!hasNeighbours(value)) throw invalid();
  // Preserve legacy witness identity, including the unversioned representation.
  if (value.version === undefined) return value;
  if (value.version !== 1) throw invalid();
  const decode = (refs: readonly unknown[]): readonly unknown[] =>
    refs.flatMap((id) => {
      if (
        typeof id !== "string" ||
        !Object.hasOwn(state.neighborChunks || {}, id)
      )
        throw invalid();
      const chunk = state.neighborChunks?.[id];
      if (!array(chunk) || !chunk.length || chunk.length > CHUNK_SIZE)
        throw invalid();
      return chunk;
    });
  return {
    preceding: decode(value.preceding),
    following: decode(value.following),
  };
}
export function storeNeighbours(
  state: NeighborChunkRead,
  value: AuthoredNeighbours,
  write: ChunkWrite,
): StoredNeighbours {
  const entries = Object.entries(state.neighborChunks || {});
  const index = new Map(entries.map(([id, ids]) => [JSON.stringify(ids), id]));
  let next = entries.length;
  const encode = (ids: readonly BlockId[]): readonly string[] => {
    const refs: string[] = [];
    for (let end = ids.length; end > 0; end -= CHUNK_SIZE) {
      const chunk = ids.slice(Math.max(0, end - CHUNK_SIZE), end),
        key = JSON.stringify(chunk);
      let id = index.get(key);
      if (id === undefined) {
        do {
          id = `n${next++}`;
        } while (Object.hasOwn(state.neighborChunks || {}, id));
        write("neighborChunks")[id] = chunk;
        index.set(key, id);
      }
      refs.push(id);
    }
    return refs.reverse();
  };
  return {
    version: 1,
    preceding: encode(value.preceding),
    following: encode(value.following),
  };
}
export function validateNeighborStorage(state: {
  readonly neighborChunks?: unknown;
  readonly nodes: Readonly<Record<string, unknown>>;
}): void {
  const chunks = state.neighborChunks;
  if (chunks === undefined) return;
  if (!chunks || typeof chunks !== "object" || array(chunks)) throw invalid();
  const entries: [string, unknown][] = Object.entries(chunks);
  for (const [key, chunk] of entries) {
    if (
      !/^n\d+$/.test(key) ||
      !array(chunk) ||
      !chunk.length ||
      chunk.length > CHUNK_SIZE ||
      chunk.some(
        (id) => typeof id !== "string" || !Object.hasOwn(state.nodes, id),
      ) ||
      new Set(chunk).size !== chunk.length
    )
      throw invalid();
  }
}
