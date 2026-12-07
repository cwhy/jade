// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
// Replace a family's slots while leaving every foreign sibling in place. New
// partitions follow their nearest preceding surviving member; removed members
// drop their slot. The input is an admitted projection, not checkpoint admission.
export function rewritePartitionSiblings(
  previousBlocks: readonly BlockId[],
  nextBlocks: readonly BlockId[],
  siblings: readonly BlockId[],
  fail: (message: string) => Error,
  sourceError = "Partition publication source is unavailable",
): readonly BlockId[] {
  const previous = new Set(previousBlocks);
  const groups = new Map<BlockId, BlockId[]>();
  let group: BlockId[] | undefined;
  for (const block of nextBlocks) {
    if (previous.has(block)) {
      group = [];
      groups.set(block, group);
    }
    if (!group) throw fail(sourceError);
    group.push(block);
  }
  return siblings.flatMap((id) =>
    previous.has(id) ? (groups.get(id) ?? []) : [id],
  );
}
