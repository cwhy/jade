// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
interface ForestNode {
  readonly live: boolean;
  readonly children?: readonly BlockId[];
}
// Traverse in source order, rejecting overlap/cycles rather than silently deduping.
// Iterable roots let callers retain their admission/error order when checking cells.
export function liveForestIds(
  state: { readonly nodes: Readonly<Record<string, ForestNode>> },
  roots: Iterable<BlockId>,
  unavailable: string,
): BlockId[] {
  const ids: BlockId[] = [],
    seen = new Set<BlockId>();
  function walk(id: BlockId): void {
    const node = state.nodes[id];
    if (!node?.live || seen.has(id)) throw Error(unavailable);
    seen.add(id);
    ids.push(id);
    for (const child of node.children || []) walk(child);
  }
  for (const root of roots) walk(root);
  return ids;
}
