// SPDX-License-Identifier: MPL-2.0
import { treeParent } from "./tree.js";
import type {
  DocumentTopology,
  DocumentTopologyNode,
} from "../types/document.js";
import type { BlockId } from "../types/text.js";
// Display fragments keep the identity of the logical container they continue.
export type ContinuationNode = DocumentTopologyNode & {
  readonly sourceContainer?: BlockId;
};
export interface ContinuationTopology extends DocumentTopology {
  readonly nodes: Readonly<Record<string, ContinuationNode>>;
}
type ListItem = Extract<ContinuationNode, { type: "list_item" }>;
export function continuationItem(
  state: ContinuationTopology,
  block: BlockId,
  owner: ContinuationNode | null | undefined = treeParent(state, block),
): ListItem | null {
  const logical = owner?.sourceContainer
    ? state.nodes[owner.sourceContainer]
    : owner;
  return logical?.type === "list_item" && logical.children.indexOf(block) > 0
    ? logical
    : null;
}
export function logicalContainerId(
  node: Pick<ContinuationNode, "id" | "sourceContainer"> | null | undefined,
): BlockId | undefined {
  return node?.sourceContainer || node?.id;
}
