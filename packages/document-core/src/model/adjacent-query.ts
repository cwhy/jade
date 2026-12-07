// SPDX-License-Identifier: MPL-2.0
import { treeParent } from "./tree.js";
import type { BlockId, ReplicaId } from "../types/text.js";
import type {
  DocumentTopology,
  DocumentTopologyNode,
  ContainerNode,
} from "../types/document.js";
import type { SourceSide } from "./source-edge-query.js";
export type AdjacentBlock = Extract<
  DocumentTopologyNode,
  {
    type:
      "paragraph" | "code" | "image" | "table" | "bullet_list" | "ordered_list";
  }
>;
export type AdjacentContainer = Extract<
  ContainerNode,
  { type: "doc" | "cell" | "list_item" }
>;
export interface AdjacentTarget {
  readonly node: AdjacentBlock;
  readonly parent: AdjacentContainer;
}
function boundaryBlock(
  node: DocumentTopologyNode | undefined,
): node is AdjacentBlock {
  return (
    !!node &&
    (node.type === "paragraph" ||
      node.type === "code" ||
      node.type === "image" ||
      node.type === "table" ||
      node.type === "bullet_list" ||
      node.type === "ordered_list")
  );
}
export function adjacentParagraphTarget(
  state: DocumentTopology,
  block: BlockId,
  side: SourceSide,
  fail: (message: string) => Error = (message) => Error(message),
): AdjacentTarget {
  const node = state.nodes[block],
    parent = treeParent(state, block);
  if (
    !boundaryBlock(node) ||
    !node.live ||
    !parent?.live ||
    !(
      parent.type === "doc" ||
      parent.type === "cell" ||
      parent.type === "list_item"
    ) ||
    !(side === "before" || side === "after")
  )
    throw fail("Block boundary is unavailable");
  return { node, parent };
}
export function adjacentLeafIds(
  action: string,
  type: "paragraph" | "code",
): { readonly id: BlockId; readonly text: ReplicaId } {
  const id = `${action}:${type}` as BlockId;
  return { id, text: `${id}:text` as ReplicaId };
}
