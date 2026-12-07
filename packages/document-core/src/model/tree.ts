// SPDX-License-Identifier: MPL-2.0
// Identity-preserving topology operations. Text/replicas are never copied here.
// Structural ownership is compare-and-restore, not whole-tree snapshots. A
// competing placement yields a recoverable conflict; descendant text is free
// to change. Inverse payloads are private to the engine's owned Undo path.
import type { BlockId } from "../types/text.js";
import type {
  DocumentTopology,
  DocumentTopologyNode,
  ContainerNode,
  NodeMap,
} from "../types/document.js";
import type {
  TreeIntent,
  TreeInverse,
  Placement,
  StructuralLocation,
} from "../types/commands.js";
interface ParentIndex {
  has(id: BlockId): boolean;
  get(id: BlockId): BlockId | undefined;
  set(id: BlockId, parent: BlockId): void;
  delete(id: BlockId): void;
}
interface TreeHost {
  write(): NodeMap;
  fail(message: string): Error;
}
function container(node: DocumentTopologyNode): node is ContainerNode {
  return Array.isArray(node.children);
}
export const treeKinds = new Set<string>([
  "treeWrap",
  "treeUnwrap",
  "treePlace",
  "treePrune",
  "treeRestore",
]);
const containers = new Set<string>([
  "bullet_list",
  "ordered_list",
  "list_item",
]);
// These indexes exist only during a synchronous tree-only projection. Every
// write in executeTree updates the scoped index. Other engine mutations use
// the ordinary lookup outside this scope; no cache survives publication.
const parentScopes = new WeakMap<DocumentTopology, ParentIndex>();
function parentIndex(state: DocumentTopology): ParentIndex {
  const result = new Map<BlockId, BlockId>();
  for (const n of Object.values(state.nodes))
    if (n.live) for (const id of n.children || []) result.set(id, n.id);
  return result;
}
export function withTreeParents<T>(state: DocumentTopology, run: () => T): T {
  if (parentScopes.has(state)) return run();
  parentScopes.set(state, parentIndex(state));
  try {
    return run();
  } finally {
    parentScopes.delete(state);
  }
}
export function treeParent(
  state: DocumentTopology,
  id: BlockId,
): ContainerNode | undefined {
  const index = parentScopes.get(state);
  if (index) {
    const parent = index.get(id),
      node = parent === undefined ? undefined : state.nodes[parent];
    return node && container(node) ? node : undefined;
  }
  return Object.values(state.nodes).find(
    (n): n is ContainerNode =>
      n.live && container(n) && n.children.includes(id),
  );
}
// A planner only needs lookup and staged writes, never enumeration of this
// overlay. It returns operations, not the transient state. Shadowing through
// a get trap also works when the source records are frozen/immutable.
// A fork inherits parent reads while shadowing only changed memberships.
// Deletion needs a tombstone so it cannot fall through to the source index.
// The source scope is stable during synchronous planning; neither fork is
// serialized or kept after its callback returns.
function forkParentIndex(base: ParentIndex): ParentIndex {
  const own = new Map<BlockId, BlockId | symbol>(),
    removed = Symbol("removed-parent");
  return {
    has(id) {
      return own.has(id) ? own.get(id) !== removed : base.has(id);
    },
    get(id) {
      const value = own.has(id) ? own.get(id) : base.get(id);
      return typeof value === "symbol" ? undefined : value;
    },
    set(id, parent) {
      own.set(id, parent);
    },
    delete(id) {
      own.set(id, removed);
    },
  };
}
export function withTreeProjection<S extends DocumentTopology, T>(
  state: S,
  run: (projected: Omit<S, "nodes"> & { nodes: NodeMap }) => T,
): T {
  const own: NodeMap = Object.create(null),
    nodes = new Proxy(own, {
      get: (target, id) =>
        typeof id === "string"
          ? Object.hasOwn(target, id)
            ? target[id]
            : state.nodes[id]
          : undefined,
    }),
    projected = { ...state, nodes };
  parentScopes.set(
    projected,
    forkParentIndex(parentScopes.get(state) || parentIndex(state)),
  );
  try {
    return run(projected);
  } finally {
    parentScopes.delete(projected);
  }
}
function putTreeNode(
  state: DocumentTopology,
  id: BlockId,
  next: DocumentTopologyNode,
  write: TreeHost["write"],
) {
  const previous = state.nodes[id],
    index = parentScopes.get(state);
  if (index) {
    if (previous?.live)
      for (const child of previous.children || [])
        if (index.get(child) === id) index.delete(child);
    if (next.live)
      for (const child of next.children || []) index.set(child, id);
  }
  write()[id] = next;
}
const token = (n: DocumentTopologyNode) => n.placement ?? null;
export function executeTree(
  state: DocumentTopology,
  intent: TreeIntent,
  action: string,
  { write, fail }: TreeHost,
): TreeInverse {
  const need = (id: BlockId): DocumentTopologyNode => {
    const n = state.nodes[id];
    if (!n?.live) throw fail("Structural target is no longer live");
    return n;
  };
  const put = (id: BlockId, next: DocumentTopologyNode) =>
    putTreeNode(state, id, next, write);
  const set = (id: BlockId, patch: { live?: boolean; placement?: Placement }) =>
    put(id, { ...needStored(id), ...patch });
  const needStored = (id: BlockId) => {
    const n = state.nodes[id];
    if (!n) throw fail("Missing structural node");
    return n;
  };
  const needContainer = (id: BlockId) => {
    const n = need(id);
    if (!container(n)) throw fail("Structural destination is unavailable");
    return n;
  };
  const children = (id: BlockId, value: readonly BlockId[]) =>
    put(id, { ...needContainer(id), children: value });
  const location = (id: BlockId): StructuralLocation => {
    const n = need(id),
      p = treeParent(state, id);
    if (!p) throw fail("Structural target has no parent");
    return {
      id,
      parent: p.id,
      before: p.children[p.children.indexOf(id) + 1] ?? null,
      placement: token(n),
    };
  };
  const expect = (id: BlockId, expected: Placement | undefined) => {
    const n = need(id);
    if (token(n) !== expected)
      throw fail("Structural placement changed; review this action");
  };
  const place = (
    id: BlockId,
    parent: BlockId,
    before: BlockId | null,
    placement: Placement,
  ) => {
    const n = need(id),
      from = treeParent(state, id),
      to = need(parent);
    if (!from || !Array.isArray(to.children))
      throw fail("Structural destination is unavailable");
    for (
      let p: DocumentTopologyNode | undefined = to;
      p;
      p = treeParent(state, p.id)
    )
      if (p.id === id) throw fail("Cannot move a node inside its descendant");
    if (before === id) throw fail("Invalid structural neighbour");
    const old = from.children.filter((x) => x !== id),
      dest = from.id === to.id ? old : [...to.children],
      at = before === null ? dest.length : dest.indexOf(before);
    if (at < 0) throw fail("Structural neighbour changed; review this action");
    dest.splice(at, 0, id);
    if (from.id !== to.id) children(from.id, old);
    children(to.id, dest);
    set(n.id, { placement });
  };
  const group = (ids: readonly BlockId[]) => {
    if (!ids?.length || new Set(ids).size !== ids.length)
      throw fail("Invalid structural group");
    const p = treeParent(state, ids[0]!);
    if (!p) throw fail("Missing structural parent");
    const at = p.children.indexOf(ids[0]!);
    if (
      ids.some((id, i) => p.children[at + i] !== id || !state.nodes[id]?.live)
    )
      throw fail("Structural group is no longer contiguous");
    return { parent: p, at };
  };
  if (intent.kind === "treePlace") {
    const old = location(intent.node);
    if (old.parent !== intent.from) throw fail("Structural source changed");
    expect(intent.node, intent.expected);
    place(intent.node, intent.parent, intent.before, action);
    return {
      kind: "treeRestore",
      mode: "place",
      node: intent.node,
      expected: action,
      ...old,
    };
  }
  if (intent.kind === "treeWrap") {
    const { parent, at } = group(intent.nodes);
    if (
      parent.id !== intent.from ||
      !containers.has(intent.type) ||
      (state.nodes[intent.id] &&
        !(
          intent.revive &&
          !state.nodes[intent.id]!.live &&
          state.nodes[intent.id]!.type === intent.type
        ))
    )
      throw fail("Invalid or reused wrapper identity");
    intent.nodes.forEach((id, i) => expect(id, intent.expected[i]));
    const previous = intent.nodes.map(location);
    put(intent.id, {
      id: intent.id,
      type: intent.type,
      live: true,
      children: [...intent.nodes],
      placement: action,
      ...(intent.type === "ordered_list" ? { order: 1 } : {}),
    });
    children(parent.id, [
      ...parent.children.slice(0, at),
      intent.id,
      ...parent.children.slice(at + intent.nodes.length),
    ]);
    for (const id of intent.nodes) set(id, { placement: action });
    return {
      kind: "treeRestore",
      mode: "unwrap",
      node: intent.id,
      expected: action,
      children: previous,
    };
  }
  if (intent.kind === "treeUnwrap" || intent.kind === "treePrune") {
    const n = needContainer(intent.node),
      old = location(n.id);
    expect(n.id, intent.expected);
    if (
      !containers.has(n.type) ||
      (intent.kind === "treePrune" && n.children.length)
    )
      throw fail("Wrapper is not empty or cannot be removed");
    const p = needContainer(old.parent),
      at = p.children.indexOf(n.id),
      previous = n.children.map(location);
    children(p.id, [
      ...p.children.slice(0, at),
      ...n.children,
      ...p.children.slice(at + 1),
    ]);
    for (const id of n.children) set(id, { placement: action });
    put(n.id, { ...n, live: false, children: [], placement: action });
    return {
      kind: "treeRestore",
      mode: "wrap",
      node: n.id,
      expected: action,
      location: old,
      children: previous,
    };
  }
  if (intent.kind !== "treeRestore") {
    const unhandled: never = intent;
    void unhandled;
    throw fail("Unknown tree operation");
  }
  if (intent.mode === "place") {
    expect(intent.node, intent.expected);
    const old = location(intent.node);
    place(intent.node, intent.parent, intent.before, intent.placement);
    return {
      kind: "treeRestore",
      mode: "place",
      node: intent.node,
      expected: intent.placement,
      ...old,
    };
  }
  if (intent.mode === "unwrap") {
    expect(intent.node, intent.expected);
    const n = needContainer(intent.node),
      old = location(n.id),
      ids = intent.children.map((x) => x.id);
    if (JSON.stringify(n.children) !== JSON.stringify(ids))
      throw fail("Wrapper acquired a structural dependency");
    ids.forEach((id, i) =>
      expect(
        id,
        intent.childExpected ? intent.childExpected[i] : intent.expected,
      ),
    );
    const p = needContainer(old.parent),
      at = p.children.indexOf(n.id),
      current = ids.map(location);
    children(p.id, [
      ...p.children.slice(0, at),
      ...ids,
      ...p.children.slice(at + 1),
    ]);
    for (const child of intent.children)
      set(child.id, { placement: child.placement });
    put(n.id, { ...n, live: false, children: [] });
    return {
      kind: "treeRestore",
      mode: "wrap",
      node: n.id,
      expected: intent.expected,
      location: old,
      children: current,
      childExpected: intent.children.map((x) => x.placement),
    };
  }
  if (intent.mode === "wrap") {
    const retired = state.nodes[intent.node],
      ids = intent.children.map((x) => x.id),
      loc = intent.location;
    if (
      !retired ||
      !container(retired) ||
      retired.live ||
      token(retired) !== intent.expected
    )
      throw fail("Wrapper lifecycle changed");
    const p = needContainer(loc.parent);
    let at;
    if (ids.length) {
      const g = group(ids);
      if (g.parent.id !== p.id) throw fail("Wrapper children changed parent");
      at = g.at;
      ids.forEach((id, i) =>
        expect(
          id,
          intent.childExpected ? intent.childExpected[i] : intent.expected,
        ),
      );
    } else {
      at =
        loc.before === null
          ? p.children.length
          : p.children.indexOf(loc.before);
      if (at < 0) throw fail("Wrapper neighbour changed");
    }
    put(retired.id, {
      ...retired,
      live: true,
      children: ids,
      placement: loc.placement,
    });
    children(p.id, [
      ...p.children.slice(0, at),
      retired.id,
      ...p.children.slice(at + ids.length),
    ]);
    const oldChildren = ids.map((id, i) => ({
      id,
      parent: p.id,
      before: ids[i + 1] ?? p.children[at + ids.length] ?? null,
      placement: intent.childExpected
        ? intent.childExpected[i]!
        : intent.expected,
    }));
    for (const child of intent.children)
      set(child.id, { placement: child.placement });
    return {
      kind: "treeRestore",
      mode: "unwrap",
      node: retired.id,
      expected: loc.placement,
      children: oldChildren,
      childExpected: intent.children.map((x) => x.placement),
    };
  }
  const unhandled: never = intent;
  void unhandled;
  throw fail("Unknown structural restoration");
}
