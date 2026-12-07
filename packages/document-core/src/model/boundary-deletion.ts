// SPDX-License-Identifier: MPL-2.0
import type {
  BoundaryRecordingRead,
  BoundaryRecordingWrite,
} from "./boundary-recording.js";
import type { BlockId } from "../types/text.js";
export interface BoundaryDeletionContext {
  readonly intern: Map<string, number>;
  cuts(block: BlockId): readonly string[];
}
const linkKey = (previous: number | null, ordinal: number, at: number) =>
  `${previous}/${ordinal}/${at}`;
const linkIndex = (state: Pick<BoundaryRecordingRead, "cutLinks">) =>
  new Map(
    state.cutLinks.map((link, id) => [
      linkKey(link.previous, link.ordinal, link.at),
      id,
    ]),
  );
// Valid only within a physical deletion pass. Offsets and membership can grow;
// structural block ownership must remain fixed while this scratch index is used.
export function deletionBoundaryContext(
  state: BoundaryRecordingRead,
): BoundaryDeletionContext {
  let indexed = 0;
  const blocks = new Map<BlockId, string[]>();
  return {
    intern: linkIndex(state),
    cuts(block) {
      while (indexed < state.boundaryOrder.length) {
        const id = state.boundaryOrder[indexed++],
          cut = id === undefined ? undefined : state.boundaries[id];
        if (id === undefined || !cut)
          throw Error("Boundary deletion marker is unavailable");
        let list = blocks.get(cut.block);
        if (!list) {
          list = [];
          blocks.set(cut.block, list);
        }
        list.push(id);
      }
      return blocks.get(block) ?? [];
    },
  };
}
export function deleteRecordedBoundaries(
  state: BoundaryRecordingRead,
  block: BlockId,
  from: number,
  length: number,
  erasure: string | null | undefined,
  batch: BoundaryDeletionContext | null | undefined,
  write: BoundaryRecordingWrite<"boundaries" | "cutLinks" | "erasures">,
): void {
  if (erasure && state.erasures[erasure])
    throw Error("Erasure identity reused");
  const intern = batch?.intern ?? linkIndex(state);
  let head: number | null = null;
  for (const id of batch ? batch.cuts(block) : state.boundaryOrder) {
    const cut = state.boundaries[id];
    if (!cut) throw Error("Boundary deletion marker is unavailable");
    if (cut.block !== block || cut.offset < from) continue;
    if (erasure && cut.offset <= from + length) {
      const at = cut.offset - from,
        key = linkKey(head, cut.ordinal, at);
      let member = intern.get(key);
      if (member === undefined) {
        member = state.cutLinks.length;
        intern.set(key, member);
        write("cutLinks").push({ previous: head, ordinal: cut.ordinal, at });
      }
      head = member;
    }
    write("boundaries")[id] = {
      ...cut,
      offset: Math.max(from, cut.offset - length),
    };
  }
  if (erasure) write("erasures")[erasure] = { length, head };
}
