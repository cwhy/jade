// SPDX-License-Identifier: MPL-2.0
import { syncDisplayHolds, syncSourceEdgeHold } from "./boundary-holds.js";
import { changedKeys } from "./changed-keys.js";
import {
  currentCreation,
  reconcileCreationContent,
} from "./creation-content.js";
import {
  attachCreation,
  detachCreation,
  isLeafCreation,
} from "./creation-geometry.js";
import {
  creationExtent,
  heldCreation,
  reviewCreationScope,
} from "./creation-queries.js";
import { setCreationVisibility } from "./creation-visibility.js";
import { isImmutable } from "./immutable.js";
import { contentRetirement } from "./retained-access.js";
import type { LanguageReadFields } from "../types/code-language.js";
import type { BlockId, Replica } from "../types/text.js";
import type { CreationGeometryHost } from "./creation-geometry.js";
import type {
  CreationContentHost,
  CreationContentRecord,
  CreationContentState,
} from "./creation-content.js";

type ProjectedNode = CreationContentState<
  NonNullable<unknown>
>["nodes"][string] &
  Pick<LanguageReadFields, "codeLanguages">;
export type CreationProjectorState<Inverse extends NonNullable<unknown>> = Omit<
  CreationContentState<Inverse>,
  "nodes"
> & { readonly nodes: Readonly<Record<string, ProjectedNode>> };

// These table identities and replica owners are read from the staged predecessor.
// Draft ownership and the predecessor lifetime remain with the legacy adapter.
export interface CreationProjectorPredecessor {
  readonly nodes: object;
  readonly creations: object;
  readonly listFamilies: object;
  readonly replicas: Readonly<Record<string, Pick<Replica, "owner">>>;
}

type CreationDependencies = Readonly<
  Record<
    string,
    {
      readonly root: BlockId;
      readonly boundary?: { readonly anchor?: BlockId } | null;
    }
  >
>;
const dependencyCache = new WeakMap<
  CreationDependencies,
  ReadonlyMap<BlockId, readonly BlockId[]>
>();

function affectedCreations<Inverse extends NonNullable<unknown>>(
  state: CreationProjectorState<Inverse>,
  base: CreationProjectorPredecessor | undefined,
): CreationContentRecord<Inverse>[] {
  // With unchanged topology and birth/cut ownership, only a changed replica
  // can affect dependent visibility. Mutable predecessors take the full pass.
  if (
    !base ||
    !isImmutable(base) ||
    state.nodes !== base.nodes ||
    state.creations !== base.creations ||
    state.listFamilies !== base.listFamilies
  )
    return Object.values(state.creations);

  const ids = new Set<string>();
  for (const key of changedKeys(base.replicas, state.replicas)) {
    for (const replica of [base.replicas[key], state.replicas[key]]) {
      const owner = replica?.owner;
      const id = owner === undefined ? undefined : state.nodes[owner]?.creation;
      if (id) ids.add(id);
    }
  }
  const affected: CreationContentRecord<Inverse>[] = [];
  for (const id of ids) {
    const record = state.creations[id];
    if (record) affected.push(record);
  }
  return affected;
}

function boundaryDependencies(
  creations: CreationDependencies,
): ReadonlyMap<BlockId, readonly BlockId[]> {
  const cached = dependencyCache.get(creations);
  if (cached) return cached;
  const dependents = new Map<BlockId, BlockId[]>();
  for (const dependent of Object.values(creations)) {
    const anchor = dependent.boundary?.anchor;
    if (!anchor) continue;
    const roots = dependents.get(anchor);
    if (roots) roots.push(dependent.root);
    else dependents.set(anchor, [dependent.root]);
  }
  if (isImmutable(creations)) dependencyCache.set(creations, dependents);
  return dependents;
}

function projectionMember(
  state: Pick<CreationProjectorState<NonNullable<unknown>>, "nodes">,
  id: BlockId,
  fail: (message: string) => Error,
): ProjectedNode {
  const node = state.nodes[id];
  if (!node) throw fail("Created projection member is unavailable");
  return node;
}

export function projectCreations<
  Inverse extends NonNullable<unknown>,
  Host extends CreationGeometryHost,
>(
  state: CreationProjectorState<Inverse>,
  base: CreationProjectorPredecessor | undefined,
  host: Host,
  createContentHost: (
    state: CreationProjectorState<NoInfer<Inverse>>,
    host: NoInfer<Host>,
  ) => CreationContentHost<NoInfer<Inverse>>,
): void {
  const dependents = boundaryDependencies(state.creations);
  let contentHost: CreationContentHost<Inverse> | undefined;
  // Boundary dependencies point to earlier births. Resolve children first so
  // Undo of the last dependent hides its now-unneeded anchor in this pass.
  for (const affected of affectedCreations(state, base).reverse()) {
    if (affected.contentApplied !== (affected.active || heldCreation(affected)))
      reconcileCreationContent(
        state,
        affected.id,
        (contentHost ??= createContentHost(state, host)),
      );
    const record = currentCreation(state, affected.id, host.fail);
    if (record.active || heldCreation(record)) continue;

    // Destructive operations own their retirement and scope tokens.
    const scope = state.nodes[record.scope];
    if (
      !scope?.live ||
      (scope.clearOwner ?? null) !== record.clearOwner ||
      record.members.some((id) => {
        const node = state.nodes[id];
        return !node || contentRetirement(node);
      })
    )
      continue;
    reviewCreationScope(state, record, host.fail);
    const { f, members, children, cutMembers } = creationExtent(
      state,
      record,
      host.fail,
    );
    const keep = new Set<BlockId>();
    for (const id of members) {
      const node = projectionMember(state, id, host.fail);
      const replica = node.text ? state.replicas[node.text] : undefined;
      if (node.text && !replica)
        throw host.fail("Created projection replica is unavailable");
      if (
        (replica?.length ?? 0) > 0 ||
        (node.type === "code" &&
          node.codeLanguages?.layers.some((layer) => layer.active)) ||
        dependents.get(id)?.some((root) => state.nodes[root]?.live)
      )
        keep.add(id);
    }
    if (f && Object.values(f.cuts).some((cut) => cut.active))
      for (const id of cutMembers) keep.add(id);
    if (keep.size) {
      keep.add(record.root);
      const first = children[0];
      if (first) keep.add(first);
    }
    for (const id of members) {
      const node = projectionMember(state, id, host.fail);
      if (node.creation !== record.id)
        host.write("nodes")[id] = { ...node, creation: record.id };
      // Inactive generated child lists retain the ordinary family tombstone.
      if (id === f?.childList && !node.live && !keep.has(id)) continue;
      setCreationVisibility(state, id, keep.has(id), host);
    }
    if (!isLeafCreation(record)) {
      const visibleChildren = children.filter((id) => keep.has(id));
      const root = state.nodes[record.root];
      if (!root?.children)
        throw host.fail("Created projection root is unavailable");
      if (
        root.children.length !== visibleChildren.length ||
        root.children.some((id, index) => id !== visibleChildren[index])
      )
        host.write("nodes")[record.root] = {
          ...root,
          children: visibleChildren,
        };
    }
    const live = keep.size > 0;
    if (live) attachCreation(state, record, host);
    else detachCreation(state, record, host);
    contentHost ??= createContentHost(state, host);
    syncSourceEdgeHold(
      currentCreation(state, record.id, host.fail),
      live,
      contentHost.holdHost(),
    );
    syncDisplayHolds(
      currentCreation(state, record.id, host.fail),
      live,
      contentHost.holdHost(),
    );
  }
}
