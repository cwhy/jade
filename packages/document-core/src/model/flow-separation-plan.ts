// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
import type { ContainerNode, DocumentTopologyNode } from "../types/document.js";
import type { RetainedBoundaryCut } from "./boundary-retention-state.js";
import type { AuthoredNeighbours } from "./neighbor-storage.js";
type List = Extract<
  ContainerNode,
  { readonly type: "ordered_list" | "bullet_list" }
>;
type Item = Extract<ContainerNode, { readonly type: "list_item" }>;
type Scope = Extract<ContainerNode, { readonly type: "doc" | "cell" }>;
type SeparationTarget =
  | { readonly kind: "paragraph"; readonly host: Scope; readonly unit: BlockId }
  | {
      readonly kind: "right-wrapper";
      readonly host: List;
      readonly unit: BlockId;
      readonly wrapper: Item;
    }
  | {
      readonly kind: "left-wrapper";
      readonly host: List;
      readonly unit: BlockId;
      readonly wrapper: Item;
      readonly leftOwner: Item;
      readonly left: BlockId;
    };
export type FlowSeparationPlan = SeparationTarget & {
  readonly after: BlockId | null;
  readonly before: BlockId | null;
  readonly neighbours: AuthoredNeighbours;
};
export interface FlowSeparationRead {
  readonly root: BlockId;
  node(id: BlockId): DocumentTopologyNode;
  parent(id: BlockId): ContainerNode | null | undefined;
  fail(message: string): Error;
}
const isList = (n: ContainerNode | null | undefined): n is List =>
  n?.type === "ordered_list" || n?.type === "bullet_list";
const single = (node: ContainerNode, block: BlockId) =>
  node.children.length === 1 && node.children[0] === block;
// Pure preflight: removing a cut may retire its own paragraph/wrapper, never an
// intervening leaf or a foreign item. The result cannot mix left/right owners.
export function planFlowSeparation(
  blocks: readonly BlockId[],
  cut: Pick<RetainedBoundaryCut, "block" | "wrapper">,
  { root, node, parent, fail }: FlowSeparationRead,
): FlowSeparationPlan {
  const reject = () =>
    fail(
      "Cross-region Undo would remove intervening content or a foreign wrapper",
    );
  const index = blocks.indexOf(cut.block),
    left = blocks[index - 1],
    right = cut.block;
  if (index < 1 || left === undefined) throw reject();
  const owner = parent(right),
    wrapper = owner?.type === "list_item" ? owner : null,
    container = wrapper ? parent(wrapper.id) : null;
  const leaves: BlockId[] = [];
  function walk(id: BlockId) {
    const n = node(id);
    if (n.text || n.type === "image") leaves.push(id);
    for (const child of n.children || []) walk(child);
  }
  walk(root);
  const scope = (id: BlockId) => {
    let n: DocumentTopologyNode | null | undefined = node(id);
    while (n && n.type !== "doc" && n.type !== "cell") n = parent(n.id);
    return n?.id;
  };
  const leftOwner = parent(left),
    leftContainer = leftOwner ? parent(leftOwner.id) : null;
  let target: SeparationTarget;
  if (
    leftOwner?.type === "list_item" &&
    leftOwner.id === cut.wrapper &&
    single(leftOwner, left) &&
    isList(leftContainer) &&
    leftContainer.children.length > 1 &&
    wrapper?.children[0] === right
  ) {
    target = {
      kind: "left-wrapper",
      host: leftContainer,
      unit: leftOwner.id,
      wrapper,
      leftOwner,
      left,
    };
  } else if (owner?.type === "doc" || owner?.type === "cell") {
    target = { kind: "paragraph", host: owner, unit: right };
  } else if (
    wrapper &&
    wrapper.id === cut.wrapper &&
    single(wrapper, right) &&
    isList(container) &&
    container.children.length > 1
  ) {
    target = {
      kind: "right-wrapper",
      host: container,
      unit: wrapper.id,
      wrapper,
    };
  } else throw reject();
  if (
    leaves[leaves.indexOf(right) - 1] !== left ||
    scope(left) !== scope(right)
  )
    throw reject();
  const at = target.host.children.indexOf(target.unit);
  return {
    ...target,
    after: target.host.children[at - 1] ?? null,
    before: target.host.children[at + 1] ?? null,
    neighbours: {
      preceding: target.host.children.slice(0, at),
      following: target.host.children.slice(at + 1),
    },
  };
}
