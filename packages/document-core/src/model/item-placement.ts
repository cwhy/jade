// SPDX-License-Identifier: MPL-2.0
import { isNonEmpty, lastNonEmpty } from "../collections/non-empty.js";
import { treeParent, withTreeProjection } from "./tree.js";
import { structuralPlan } from "./structural-plan.js";
import type { BlockId } from "../types/text.js";
import type { NonEmpty } from "../types/content.js";
import type {
  DocumentTopology,
  DocumentTopologyNode,
} from "../types/document.js";
import type { StructuralCommandBatch } from "../types/commands.js";
import type { StructuralPlan } from "./structural-plan.js";
export interface CreatedItemMove {
  readonly kind: "creationItemMove";
  readonly creation: string;
  readonly basis: string | null;
  readonly root: BlockId;
  readonly outdent: boolean;
}
type ListNode = Extract<
  DocumentTopologyNode,
  { type: "ordered_list" | "bullet_list" }
>;
const list = (n: DocumentTopologyNode | undefined): n is ListNode =>
  n?.type === "bullet_list" || n?.type === "ordered_list";
export type ItemPlacementBuilder = Pick<
  StructuralPlan,
  "node" | "place" | "wrap" | "unwrap" | "prune"
> & { parent(id: BlockId): DocumentTopologyNode | undefined };
function outdent(
  b: ItemPlacementBuilder,
  ids: NonEmpty<BlockId>,
  owner: ListNode,
): void {
  const parent = b.parent(owner.id),
    at = owner.children.indexOf(ids[0]);
  if (!parent) throw Error("List exit would cross a container boundary");
  if (parent.type === "list_item") {
    const grand = b.parent(parent.id);
    if (!list(grand)) throw Error("Invalid nested list");
    const current = b.node(owner.id);
    if (!list(current)) throw Error("Invalid nested list");
    const following = current.children.slice(at + ids.length);
    if (isNonEmpty(following)) {
      const wrapper = b.wrap(following, owner.type);
      b.place(wrapper, lastNonEmpty(ids), null);
    }
    const before =
      grand.children[grand.children.indexOf(parent.id) + 1] ?? null;
    for (const id of ids) b.place(id, grand.id, before);
    b.prune(owner.id);
    return;
  }
  if (parent.type !== "doc" && parent.type !== "cell")
    throw Error("List exit would cross a container boundary");
  const current = b.node(owner.id);
  if (!list(current)) throw Error("Invalid nested list");
  const following = current.children.slice(at + ids.length);
  let before = parent.children[parent.children.indexOf(owner.id) + 1] ?? null;
  if (isNonEmpty(following)) {
    const trailing = b.wrap(following, owner.type);
    b.place(trailing, parent.id, before);
    before = trailing;
  }
  for (const id of ids) {
    b.place(id, parent.id, before);
    b.unwrap(id);
  }
  b.prune(owner.id);
}
export function appendItemPlacement(
  b: ItemPlacementBuilder,
  ids: NonEmpty<BlockId>,
  owner: ListNode,
  lift: boolean,
): void {
  if (lift) {
    outdent(b, ids, owner);
    return;
  }
  const previous = owner.children[owner.children.indexOf(ids[0]) - 1];
  if (!previous) return;
  const previousItem = b.node(previous);
  if (previousItem?.type !== "list_item")
    throw Error("Invalid previous list item");
  const last = b.node(previousItem.children.at(-1));
  if (list(last) && last.type === owner.type)
    for (const id of ids) b.place(id, last.id, null);
  else {
    const wrapper = b.wrap(ids, owner.type);
    b.place(wrapper, previous, null);
  }
}
export function creationItemSteps(
  state: DocumentTopology,
  intent: CreatedItemMove,
  action: string,
  fail: (message: string) => Error,
  revive = false,
): StructuralCommandBatch {
  const root = state.nodes[intent.root],
    owner = treeParent(state, intent.root);
  if (root?.type !== "list_item" || !root.live || !list(owner))
    throw fail("Whole-item placement target unavailable");
  return withTreeProjection(state, (projected) => {
    const b = structuralPlan(projected, action, fail, { revive });
    appendItemPlacement(b, [root.id], owner, intent.outdent);
    const intents = b.intents;
    if (!isNonEmpty(intents)) throw fail("Whole-item placement became a no-op");
    return {
      kind: "batch",
      intents,
    };
  });
}
