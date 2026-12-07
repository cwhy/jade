// SPDX-License-Identifier: MPL-2.0
import { treeParent, executeTree } from "./tree.js";
import type { BlockId } from "../types/text.js";
import type {
  NodeMap,
  DocumentTopology,
  DocumentTopologyNode,
  ContainerNode,
} from "../types/document.js";
import type { TreeCommand, WrapperKind } from "../types/commands.js";
import type { NonEmpty } from "../types/content.js";
export interface StructuralPlan {
  readonly intents: readonly TreeCommand[];
  node(id: BlockId | undefined): DocumentTopologyNode | undefined;
  parent(id: BlockId): ContainerNode;
  place(id: BlockId, destination: BlockId, before?: BlockId | null): void;
  wrap(ids: NonEmpty<BlockId>, type: WrapperKind, id?: BlockId): BlockId;
  unwrap(id: BlockId): void;
  prune(id: BlockId): void;
}
// The caller supplies a temporary node projection. One builder owns command
// stamps, acceptance order and wrapper identities for all structural planners.
export function structuralPlan(
  state: DocumentTopology & { nodes: NodeMap },
  action: string,
  fail: (message: string) => Error,
  { offset = 0, revive = false }: { offset?: number; revive?: boolean } = {},
): StructuralPlan {
  const intents: TreeCommand[] = [];
  let counter = 0;
  const node = (id: BlockId | undefined) =>
    id === undefined ? undefined : state.nodes[id];
  const need = (id: BlockId) => {
    const n = node(id);
    if (!n) throw fail("Structural planning target unavailable");
    return n;
  };
  const parent = (id: BlockId) => {
    const p = treeParent(state, id);
    if (!p) throw fail("Structural planning parent unavailable");
    return p;
  };
  const add = (intent: TreeCommand) => {
    executeTree(state, intent, `${action}:part:${offset + intents.length}`, {
      write: () => state.nodes,
      fail,
    });
    intents.push(intent);
  };
  return {
    intents,
    node,
    parent,
    place(id, destination, before = null) {
      add({
        kind: "treePlace",
        node: id,
        from: parent(id).id,
        parent: destination,
        before,
        expected: need(id).placement ?? null,
      });
    },
    wrap(ids, type, id = `${action}:list:${++counter}` as BlockId) {
      add({
        kind: "treeWrap",
        id,
        type,
        nodes: ids,
        from: parent(ids[0]).id,
        expected: ids.map((id) => need(id).placement ?? null),
        ...(revive ? { revive: true } : {}),
      });
      return id;
    },
    unwrap(id) {
      add({
        kind: "treeUnwrap",
        node: id,
        expected: need(id).placement ?? null,
      });
    },
    prune(id) {
      const n = node(id);
      if (
        n?.live &&
        (n.type === "ordered_list" || n.type === "bullet_list") &&
        !n.children.length
      )
        add({ kind: "treePrune", node: id, expected: n.placement ?? null });
    },
  };
}
