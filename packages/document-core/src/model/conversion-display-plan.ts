// SPDX-License-Identifier: MPL-2.0
import { originScopes } from "./conversion-origin-plan.js";
import type { OriginScopes } from "./conversion-origin-plan.js";
import { projectContainerHomes } from "./container-placement-query.js";
import type { HomePlacement } from "./container-placement-state.js";
import type { Contribution } from "../types/contribution.js";
import type { Atom, BlockId } from "../types/text.js";
import type {
  DisplayToken,
  DisplayGroup,
  DisplayBoundary,
  DocumentViewNode,
} from "../types/read-view.js";
export interface DisplayConversionEffect {
  readonly id: string;
  readonly target: "paragraph" | "code";
  readonly members: ReadonlySet<BlockId | undefined>;
  readonly edges: readonly string[];
}
export interface ConversionDisplayPort {
  kind(block: BlockId): DisplayGroup["type"];
  boundary(block: BlockId): string;
  nativeCodeFamily(block: BlockId): string | null;
}
type MutableGroup = Omit<DisplayGroup, "blocks" | "boundaries"> & {
  blocks: [BlockId, ...BlockId[]];
  boundaries: { -readonly [K in keyof DisplayBoundary]: DisplayBoundary[K] }[];
};
export function planConversionDisplay(
  children: readonly BlockId[],
  rawChildren: readonly BlockId[],
  virtual: ReadonlyMap<BlockId, DocumentViewNode>,
  effects: readonly DisplayConversionEffect[],
  host: ConversionDisplayPort,
): readonly DisplayGroup[] {
  const winners = new Map<BlockId, DisplayConversionEffect>();
  for (const effect of effects)
    for (const member of effect.members)
      if (member !== undefined) winners.set(member, effect);
  const raw = new Set(rawChildren),
    families = new Map<BlockId, string | null>();
  const family = (block: BlockId) => {
    const cached = families.get(block);
    if (cached !== undefined) return cached;
    const value = host.nativeCodeFamily(block);
    families.set(block, value);
    return value;
  };
  const result: MutableGroup[] = [];
  let previous: BlockId | undefined,
    previousType: DisplayGroup["type"] | undefined,
    previousWinner: DisplayConversionEffect | undefined,
    group: MutableGroup | undefined;
  for (const id of children) {
    const winner = winners.get(id),
      type = winner?.target ?? host.kind(id);
    const before = previous === undefined ? null : host.boundary(id);
    const join =
      previous !== undefined &&
      type === previousType &&
      ((winner !== undefined &&
        winner === previousWinner &&
        (type === "code" ||
          (before !== null && winner.edges.includes(before)))) ||
        (type === "code" &&
          !winner &&
          !previousWinner &&
          family(id) &&
          family(id) === family(previous)));
    if (join && group && before !== null) {
      group.blocks.push(id);
      group.boundaries.push({ id: before, right: id });
    } else {
      const node = virtual.get(id);
      group = {
        id,
        type,
        blocks: [id],
        boundaries: [],
        ...(!raw.has(id) && !virtual.has(id) ? { projectedParent: true } : {}),
        ...(node ? { node } : {}),
        ...(type === "code" && winner?.target === "code"
          ? { conversion: winner.id }
          : {}),
      };
      result.push(group);
    }
    previous = id;
    previousType = type;
    previousWinner = winner;
  }
  return result;
}

// Projection reads are reused within one call only. No membership cache survives
// a state change or becomes authoritative retained state.
export function projectConversionEffects<
  C extends Omit<DisplayConversionEffect, "members">,
>(
  entries: readonly C[],
  owner: ReadonlyMap<BlockId, BlockId>,
  members: (entry: C) => readonly BlockId[],
): readonly (C & {
  readonly rawMembers: ReadonlySet<BlockId>;
  readonly members: ReadonlySet<BlockId | undefined>;
})[] {
  return entries.map((entry) => {
    const ids = members(entry);
    return {
      ...entry,
      rawMembers: new Set(ids),
      members: new Set(ids.map((id) => owner.get(id))),
    };
  });
}

export interface ConversionTokenPort {
  kind(block: BlockId): DisplayGroup["type"];
  text(block: BlockId): readonly Atom[];
}
export function conversionDisplayTokens(
  group: DisplayGroup,
  host: ConversionTokenPort,
): readonly DisplayToken[] {
  if (group.type !== "paragraph" && group.type !== "code") return [];
  const tokens: DisplayToken[] = [];
  for (const [index, id] of group.blocks.entries()) {
    if (index) {
      const boundary = group.boundaries[index - 1];
      if (!boundary) throw Error("Missing displayed text boundary");
      if (!boundary.hidden)
        tokens.push({ ...boundary, char: "\n", marks: [], boundary: true });
    }
    const kind = host.kind(id);
    if (kind === "paragraph" || kind === "code")
      for (const atom of host.text(id)) tokens.push({ ...atom, source: id });
  }
  return tokens;
}

// The coordinator owns temporary projection maps. Ports expose read capabilities,
// not writable document state or an assertion that legacy reducers are migrated.
export interface LayoutConversion
  extends OriginScopes, Omit<DisplayConversionEffect, "members"> {
  readonly active: boolean;
  readonly parent: BlockId;
}
export interface LayoutPlacement extends HomePlacement {
  readonly scope: BlockId;
}
export type ProjectedConversion<C> = C & {
  readonly rawMembers: ReadonlySet<BlockId>;
  readonly members: ReadonlySet<BlockId | undefined>;
};
export interface ConversionLayoutPort<
  C extends LayoutConversion,
  P extends LayoutPlacement,
> {
  children(): readonly BlockId[] | undefined;
  ledger(): readonly C[];
  retired(entry: C): boolean;
  retainsList(entry: C): boolean;
  placements(): readonly P[];
  directOwners(): ReadonlyMap<BlockId, BlockId>;
  scopedOwners(scope: string | null | undefined): ReadonlyMap<BlockId, BlockId>;
  members(entry: C): readonly BlockId[];
  projectScope(
    scope: BlockId,
    effects: readonly ProjectedConversion<C>[],
    structural: readonly C[],
    owner: ReadonlyMap<BlockId, BlockId>,
    placements: readonly P[],
  ): readonly (BlockId | DocumentViewNode)[];
  moveSections(
    children: readonly BlockId[],
    placements: readonly P[],
  ): readonly BlockId[];
  readonly display: ConversionDisplayPort;
  join(groups: readonly DisplayGroup[]): readonly DisplayGroup[];
  fail(message: string): never;
}
export function planConversionLayout<
  C extends LayoutConversion,
  P extends LayoutPlacement,
>(parent: BlockId, host: ConversionLayoutPort<C, P>): readonly DisplayGroup[] {
  const initial = host.children();
  if (!initial) host.fail("missing container");
  const entries = host.ledger();
  const active = entries.filter(
    (entry) => entry.active && !host.retired(entry) && entry.parent === parent,
  );
  // Text retirement suspends style, but original list ownership can survive.
  const structural = entries.filter(
    (entry) => entry.parent === parent && host.retainsList(entry),
  );
  const allPlacements = host.placements(),
    placements = allPlacements.filter((p) => !p.outer);
  const rawChildren = projectContainerHomes(initial, allPlacements);
  const displaced = new Set(placements.flatMap((p) => p.roots));
  const scopes = new Set([
    ...active.flatMap(originScopes),
    ...structural.map((entry) => entry.scope),
    ...placements.map((p) => p.scope),
  ]);
  const owner = new Map(host.directOwners());
  for (const scope of scopes)
    for (const [source, block] of host.scopedOwners(scope))
      owner.set(source, block);
  const effects = projectConversionEffects(active, owner, (entry) =>
    host.members(entry),
  );
  const virtual = new Map<BlockId, DocumentViewNode>();
  const children = rawChildren.flatMap((id) => {
    if (displaced.has(id)) return [];
    if (!scopes.has(id)) return [id];
    return host
      .projectScope(
        id,
        effects,
        structural,
        owner,
        placements.filter((p) => p.scope === id),
      )
      .map((node) => {
        if (typeof node === "string") return node;
        virtual.set(node.id, node);
        return node.id;
      });
  });
  const ordered = host.moveSections(children, placements);
  return host.join(
    planConversionDisplay(ordered, rawChildren, virtual, effects, {
      ...host.display,
      kind: (id) => virtual.get(id)?.type ?? host.display.kind(id),
    }),
  );
}

export interface DisplayJoinRead extends Contribution {
  readonly parent: BlockId;
}
export interface DisplayJoinProjectionPort<C extends DisplayJoinRead> {
  entries(): readonly C[];
  retired(entry: C): boolean;
  endpoints(entry: C): readonly [BlockId, BlockId];
}
// A display join hides separators; it never combines the retained owners.
export function joinedConversionDisplay<C extends DisplayJoinRead>(
  parent: BlockId,
  input: readonly DisplayGroup[],
  host: DisplayJoinProjectionPort<C>,
): readonly DisplayGroup[] {
  const active = host
    .entries()
    .filter(
      (entry) =>
        entry.active && !host.retired(entry) && entry.parent === parent,
    );
  if (!active.length) return input;
  const joins = new Map<string, C>();
  const key = (left: BlockId, right: BlockId) => left + "\0" + right;
  for (const entry of active) {
    const [left, right] = host.endpoints(entry);
    joins.set(key(left, right), entry);
  }
  const result: MutableGroup[] = [];
  for (const original of input) {
    const group: MutableGroup = {
      ...original,
      blocks: [...original.blocks],
      boundaries: original.boundaries.map((boundary) => ({ ...boundary })),
    };
    for (const [index, right] of group.blocks.entries()) {
      const left = group.blocks[index - 1];
      if (left !== undefined && joins.has(key(left, right))) {
        const boundary = group.boundaries[index - 1];
        if (!boundary) throw Error("Missing displayed text boundary");
        boundary.hidden = true;
      }
    }
    const previous = result.at(-1);
    const seam =
      previous &&
      joins.get(
        key(previous.blocks.at(-1) ?? previous.blocks[0], group.blocks[0]),
      );
    if (
      seam &&
      previous &&
      previous.type === "paragraph" &&
      group.type === "paragraph"
    ) {
      previous.boundaries.push(
        { id: seam.id, right: group.blocks[0], hidden: true },
        ...group.boundaries,
      );
      previous.blocks.push(...group.blocks);
    } else result.push(group);
  }
  return result;
}
