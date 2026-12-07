// SPDX-License-Identifier: MPL-2.0
import { contentRetirement } from "./retained-access.js";
import { treeParent } from "./tree.js";
import type { StableGap } from "../types/selection.js";
import type { BlockId } from "../types/text.js";
import type { DocumentTopologyNode } from "../types/document.js";
import type { Placement } from "../types/commands.js";
import type { ProjectedJoin } from "../types/retained.js";
import type { JoinTarget } from "./join-contribution-state.js";
import type {
  CreationQueryState,
  CreationScopeRecord,
  CreationPlacementRead,
  CreationExtentRecord,
  CreationExtent,
  CreationFamily,
  CreationProseOwner,
  WrapperRestoration,
} from "./creation-query-state.js";
export function creationExtent<Family extends CreationFamily>(
  state: Pick<CreationQueryState, "nodes"> & {
    readonly listFamilies: Readonly<Record<string, Family>>;
  },
  r: CreationExtentRecord,
  fail: (message: string) => Error,
): CreationExtent<Family> {
  const fs = Object.values(state.listFamilies).filter((f) =>
    r.members.includes(f.source),
  );
  if (fs.length > 1)
    throw fail("Created extent spans unsupported paragraph families");
  const f = fs[0];
  if (!f)
    return {
      f: null,
      roots: [r.root],
      members: r.members,
      children: r.children,
      cutMembers: [],
      lineageMembers: [],
    };
  const lineageMembers = [
    f.source,
    ...Object.values(f.cuts).map((c) => c.block),
  ];
  const paragraphGrammar = () =>
    ["prose", "flow"].includes(f.kind ?? "") &&
    !(
      f.kind === "flow" && f.regions?.some((region) => region.kind !== "prose")
    );
  if (r.kind === "paragraph") {
    if (!paragraphGrammar())
      throw fail("Created paragraph changed its retained grammar");
    const members = [...new Set([...r.members, ...f.layout.blocks])];
    return {
      f,
      roots: f.layout.blocks,
      members,
      children: [],
      cutMembers: f.layout.blocks,
      lineageMembers,
    };
  }
  if (f.kind) {
    if (!paragraphGrammar())
      throw fail("Created extent changed its paragraph grammar");
    const children = r.children.flatMap((id) =>
      id === f.source ? f.layout.blocks : [id],
    );
    const members = [...new Set([...r.members, ...f.layout.blocks])];
    return {
      f,
      roots: [r.root],
      members,
      children,
      cutMembers: [r.root, ...f.layout.blocks],
      lineageMembers,
    };
  }
  if (f.homeItem !== r.root || f.list !== r.parent)
    throw fail("Created forest changed its retained family scope");
  const { parentItems, childItems, home } = f.layout;
  // List-only fields are required here; the broad read capability also admits
  // prose and legacy family kinds without pretending they have list structure.
  if (!parentItems || !childItems || home === undefined || !f.rest)
    throw fail("Created forest has no retained list layout");
  const head = f.layout.blocks[home];
  if (head === undefined)
    throw fail("Created forest acquired an unrelated structural dependency");
  const child = f.generatedChildList ? f.childList : null;
  if (f.generatedChildList && (!child || !state.nodes[child]))
    throw fail("Created forest has no generated child list");
  const members = [
    ...new Set([
      ...r.members,
      ...f.layout.blocks,
      ...parentItems,
      ...childItems,
      ...(child ? [child] : []),
    ]),
  ];
  const children = [
    head,
    ...(child && state.nodes[child]?.live ? [child] : []),
    ...f.rest,
  ];
  if (children.some((id) => !members.includes(id)))
    throw fail("Created forest acquired an unrelated structural dependency");
  return {
    f,
    roots: parentItems,
    members,
    children,
    cutMembers: [
      ...f.layout.blocks,
      ...parentItems,
      ...childItems,
      ...(child && state.nodes[child]?.live ? [child] : []),
    ],
    lineageMembers,
  };
}
// Only wrap-restoration inverses need lineage expansion. Generic batch dispatch
// remains at the unconverted command boundary and preserves other inverse kinds.
export function restoreCreatedWrapper(
  state: Pick<CreationQueryState, "nodes" | "listFamilies" | "creations">,
  inverse: WrapperRestoration,
  creations: readonly string[],
  fail: (message: string) => Error,
): WrapperRestoration {
  const r = creations
    .map((id) => {
      const r = state.creations[id];
      if (!r) throw fail("Unknown created extent");
      return r;
    })
    .find((r) => r.root === inverse.node);
  if (!r) return inverse;
  const extent = creationExtent(state, r, fail);
  if (!extent.f?.kind) return inverse;
  const previous = new Map(
      inverse.children.map((child, index) => {
        const expected = inverse.childExpected
          ? inverse.childExpected[index]
          : inverse.expected;
        if (expected === undefined)
          throw fail("Created extent has incomplete placement witnesses");
        return [child.id, { child, expected }];
      }),
    ),
    known = new Set(extent.lineageMembers);
  for (const id of previous.keys())
    if (
      !extent.children.includes(id) &&
      (!known.has(id) ||
        state.nodes[id]?.live ||
        state.nodes[id]?.clearedBy ||
        state.nodes[id]?.structureDeletedBy)
    )
      throw fail("Created extent lost an independent structural member");
  const childExpected: Placement[] = [];
  const children = extent.children.map((id, i) => {
    const prior = previous.get(id);
    if (prior) {
      childExpected.push(prior.expected);
      return prior.child;
    }
    const node = state.nodes[id];
    if (!known.has(id) || !node?.live)
      throw fail("Unknown member in created extent");
    const placement = node.placement ?? null;
    childExpected.push(placement);
    return {
      id,
      parent: inverse.node,
      before: extent.children[i + 1] ?? null,
      placement,
    };
  });
  return { ...inverse, children, childExpected };
}
export function paragraphCreation(
  state: Pick<CreationQueryState, "nodes" | "listFamilies" | "creations">,
  block: BlockId,
): CreationExtentRecord | null {
  const family = Object.values(state.listFamilies).find(
    (f) =>
      f.source === block ||
      Object.values(f.cuts).some((c) => c.block === block),
  );
  const source = family?.source ?? block,
    owner = state.nodes[source]?.creation;
  const r = owner === undefined ? undefined : state.creations[owner];
  return r?.kind === "paragraph" ? r : null;
}
export function retainedParagraphParent(
  state: Pick<CreationQueryState, "nodes" | "creationPlacements">,
  r: CreationExtentRecord,
  parent: DocumentTopologyNode | null | undefined,
): boolean {
  if (r.kind !== "paragraph" || !parent) return false;
  let scope: DocumentTopologyNode | undefined = parent;
  while (scope && scope.type !== "doc" && scope.type !== "cell")
    scope = treeParent(state, scope.id);
  return (
    scope?.id === r.scope &&
    (parent.id === r.parent ||
      Object.values(state.creationPlacements).some(
        (p) =>
          p.creations.includes(r.id) &&
          p.intent.kind === "creationParagraphExit" &&
          p.destination === parent.id,
      ))
  );
}
// A lineage mismatch does not exclude the owner's node kind. This is a
// relationship query, not a bidirectional type predicate.
export function creationProseContainer(
  state: CreationQueryState,
  source: BlockId,
  owner: DocumentTopologyNode | null | undefined,
): boolean {
  const basis =
    Object.values(state.listFamilies).find((f) =>
      f.layout.blocks.includes(source),
    )?.source ?? source;
  const id = state.nodes[basis]?.creation,
    r = id === undefined ? undefined : state.creations[id];
  return (
    !!r &&
    r.members.includes(basis) &&
    !!owner &&
    ((r.kind === "paragraph" &&
      retainedParagraphParent(state, r, owner) &&
      (owner.type === "doc" ||
        owner.type === "cell" ||
        owner.type === "list_item")) ||
      (owner.id === r.root && owner.type === "list_item") ||
      (owner.id === r.scope && (owner.type === "doc" || owner.type === "cell")))
  );
}
export function creationProseParent(
  state: CreationQueryState,
  family: Pick<CreationFamily, "source" | "layout">,
  parent: (id: BlockId) => DocumentTopologyNode | null | undefined,
): CreationProseOwner | null {
  const owner = parent(family.source);
  return owner &&
    (owner.type === "doc" ||
      owner.type === "cell" ||
      owner.type === "list_item") &&
    creationProseContainer(state, family.source, owner) &&
    family.layout.blocks.every((id) => parent(id)?.id === owner.id)
    ? owner
    : null;
}

export interface CreationGapRead {
  readonly deleted: Readonly<Record<string, unknown>>;
  readonly replicas: Readonly<Record<string, { readonly owner: BlockId }>>;
  readonly nodes: Readonly<
    Record<string, { readonly id: BlockId; readonly creation?: string }>
  >;
  readonly creations: Readonly<
    Record<
      string,
      { readonly active: boolean; readonly members: readonly BlockId[] }
    >
  >;
}
// A query over admitted creation lineage, not validation of a saved gap/state.
export function creationGapAfterStart(
  state: CreationGapRead,
  gap: StableGap | null | undefined,
): boolean {
  if (gap?.codec !== 2 || !gap.left || !state.deleted[gap.left]) return false;
  const source = state.replicas[gap.text];
  const node = source === undefined ? undefined : state.nodes[source.owner];
  if (!node?.creation) return false;
  const creation = state.creations[node.creation];
  return (
    !!creation &&
    !creation.active &&
    gap.offset > 0 &&
    creation.members.includes(node.id)
  );
}

export function heldCreation(
  record: Pick<CreationScopeRecord, "holds">,
): boolean {
  return Object.values(record.holds).some(Boolean);
}

export interface CreationJoinRead {
  readonly joinProjection: readonly ProjectedJoin[];
  readonly listJoins: Readonly<
    Record<
      string,
      Pick<JoinTarget, "right"> & {
        readonly creator?: Pick<NonNullable<JoinTarget["creator"]>, "family"> | null;
      }
    >
  >;
  readonly listFamilies: Readonly<Record<string, Pick<CreationFamily, "source">>>;
  readonly nodes: Readonly<
    Record<string, Pick<CreationPlacementRead["nodes"][string], "creation">>
  >;
  readonly creations: Readonly<
    Record<
      string,
      Pick<CreationScopeRecord, "holds"> & { readonly active: boolean }
    >
  >;
}
// A rendered join may hide an independent cut that keeps an inactive birth live.
export function creationRequiresJoinExpansion(state: CreationJoinRead): boolean {
  return state.joinProjection.some(({ boundary }) => {
    const join = state.listJoins[boundary];
    if (!join) return false;
    const family = join.creator && state.listFamilies[join.creator.family];
    const owner = state.nodes[family?.source ?? join.right]?.creation;
    const record = owner && state.creations[owner];
    return !!record && !record.active && !heldCreation(record);
  });
}
export function reviewCreationScope(
  state: Pick<CreationPlacementRead, "nodes">,
  record: CreationScopeRecord,
  fail: (message: string) => Error,
): void {
  const scope = state.nodes[record.scope],
    parent = state.nodes[record.parent];
  if (
    !scope ||
    contentRetirement(scope) ||
    !scope.live ||
    !parent ||
    contentRetirement(parent) ||
    (!parent.live && !heldCreation(record)) ||
    (scope.clearOwner ?? null) !== record.clearOwner
  )
    throw fail("Created content scope was cleared or deleted");
  for (const id of record.members) {
    const node = state.nodes[id];
    if (!node || contentRetirement(node))
      throw fail("Created content was explicitly cleared or deleted");
  }
}
export function reviewRetainedCreationPlacement(
  state: CreationPlacementRead,
  record: CreationExtentRecord,
  fail: (message: string) => Error,
): void {
  const root = state.nodes[record.root],
    owner = treeParent(state, record.root);
  if (
    !state.nodes[record.parent]?.live ||
    !root ||
    (!root.live && !root.creationHidden) ||
    (owner &&
      owner.id !== record.parent &&
      !retainedParagraphParent(state, record, owner))
  )
    throw fail("Pasted item placement changed; Undo needs structural review");
  const { roots, children } = creationExtent(state, record, fail);
  if (
    roots.some((id) => {
      const parent = treeParent(state, id);
      return (
        parent &&
        parent.id !== record.parent &&
        !retainedParagraphParent(state, record, parent)
      );
    })
  )
    throw fail("Pasted item placement changed; Undo needs structural review");
  const expected = children.filter((id) => state.nodes[id]?.live);
  if (
    record.kind !== "paragraph" &&
    record.kind !== "code" &&
    root.live &&
    (!root.children ||
      root.children.length !== expected.length ||
      root.children.some((id, i) => id !== expected[i]))
  )
    throw fail("Pasted item children changed; Undo needs structural review");
}
