// SPDX-License-Identifier: MPL-2.0
import { originScopes } from "./conversion-origin-plan.js";
import type { OriginScopes } from "./conversion-origin-plan.js";
import { conversionHasBasis } from "./conversion-bases.js";
import type { ConversionBasisRead } from "./conversion-bases.js";
import type { ConversionMarkerSlot } from "./conversion-numbering.js";
import type { BlockId } from "../types/text.js";
export interface ScopedGroupSource extends OriginScopes, ConversionBasisRead {
  readonly id: string;
  readonly listGroup?: string | undefined;
  readonly numbering?: readonly ConversionMarkerSlot[] | undefined;
}
export interface OriginalGroupSource extends ScopedGroupSource {
  readonly scope: string;
  readonly listGroup: string;
}
export interface ScopedGroupEffect extends ScopedGroupSource {
  readonly rawMembers: ReadonlySet<BlockId>;
}
// A missing projected owner is explicit; this intermediate plan is not a
// certification that every retained source currently has a displayed block.
type Members = ReadonlySet<BlockId | undefined>;
interface PendingGroup {
  id: string;
  members: Set<BlockId | undefined>;
  rawMembers: Set<BlockId>;
  rank: number;
  numbering: readonly ConversionMarkerSlot[] | null | undefined;
  retainItem: boolean;
  structural?: true;
}
export type ScopedConversionGroup = Readonly<
  Omit<PendingGroup, "numbering" | "rawMembers" | "members">
> & {
  readonly members: Members;
  readonly rawMembers: ReadonlySet<BlockId>;
  readonly numbering: readonly ConversionMarkerSlot[];
};
export interface ScopedGroupPort {
  originals(effect: ScopedGroupEffect): readonly OriginalGroupSource[];
  members(source: OriginalGroupSource): readonly BlockId[];
  order(): readonly BlockId[];
  ledger(): readonly ScopedGroupSource[];
  retainedItems(
    numbering: readonly ConversionMarkerSlot[] | undefined,
  ): readonly BlockId[];
  retainItem(members: Members): Members;
  retainedNumbering(
    numbering: readonly ConversionMarkerSlot[],
    members: Members,
  ): readonly ConversionMarkerSlot[];
  fail(message: string): never;
}
function requireNumbering(
  groups: PendingGroup[],
  fail: ScopedGroupPort["fail"],
): asserts groups is (PendingGroup & {
  numbering: readonly ConversionMarkerSlot[];
})[] {
  if (groups.some((group) => !group.numbering))
    fail("Missing active conversion numbering basis");
}
export function planScopedConversionGroups(
  scope: string,
  effects: readonly ScopedGroupEffect[],
  structural: readonly OriginalGroupSource[],
  owner: ReadonlyMap<BlockId, BlockId>,
  host: ScopedGroupPort,
): readonly ScopedConversionGroup[] {
  const groups = new Map<string, PendingGroup>();
  let positions: Map<BlockId, number> | undefined,
    numberingByGroup:
      Map<string | undefined, readonly ConversionMarkerSlot[]> | undefined;
  const orderIndex = () => {
    if (!positions) {
      const index = new Map<BlockId, number>();
      host.order().forEach((id, rank) => {
        if (!index.has(id)) index.set(id, rank);
      });
      positions = index;
    }
    return positions;
  };
  const rank = (id: BlockId) => orderIndex().get(id) ?? -1;
  const fallback = (id: string) => {
    if (!numberingByGroup) {
      numberingByGroup = new Map();
      for (const entry of host.ledger())
        if (entry.numbering && !numberingByGroup.has(entry.listGroup))
          numberingByGroup.set(entry.listGroup, entry.numbering);
    }
    return numberingByGroup.get(id);
  };
  const create = (
    id: string,
    numbering: PendingGroup["numbering"],
  ): PendingGroup => ({
    id,
    members: new Set(),
    rawMembers: new Set(),
    rank: Infinity,
    numbering,
    retainItem: false,
  });
  for (const effect of effects.filter((entry) =>
    originScopes(entry).includes(scope),
  )) {
    for (const basis of host
      .originals(effect)
      .filter((entry) => entry.scope === scope)) {
      let group = groups.get(basis.listGroup);
      if (!group) {
        group = create(basis.listGroup, null);
        groups.set(basis.listGroup, group);
      }
      group.retainItem ||= conversionHasBasis(effect);
      const owned = new Set(host.members(basis));
      // The original query validates scope order even for an empty intersection.
      orderIndex();
      const visible = group.members;
      for (const member of effect.rawMembers)
        if (owned.has(member)) {
          group.rawMembers.add(member);
          visible.add(owner.get(member));
          group.rank = Math.min(group.rank, rank(member));
        }
      group.numbering ||= basis.numbering || fallback(basis.listGroup);
    }
  }
  const retained = new Set<string>();
  for (const entry of structural.filter((entry) => entry.scope === scope)) {
    const key = entry.listGroup;
    if (retained.has(key)) continue;
    retained.add(key);
    const numbering = entry.numbering || fallback(key),
      members = host.retainedItems(numbering);
    if (!members.length) continue;
    let group = groups.get(key);
    if (!group) {
      group = create(key, numbering);
      groups.set(key, group);
    }
    orderIndex();
    group.structural = true;
    const visible = group.members;
    for (const member of members) {
      visible.add(owner.get(member) || member);
      group.rank = Math.min(group.rank, rank(member));
    }
  }
  const ordered = [...groups.values()].sort((a, b) => a.rank - b.rank),
    claimed = new Set<BlockId>();
  for (const group of ordered)
    for (const member of group.rawMembers) {
      if (claimed.has(member))
        host.fail("Overlapping original conversion sources");
      claimed.add(member);
    }
  requireNumbering(ordered, host.fail);
  const originals = new Set(
    effects
      .filter((entry) => !conversionHasBasis(entry))
      .map((entry) => entry.listGroup),
  );
  return ordered.map((group) => {
    const members = group.retainItem
        ? host.retainItem(group.members)
        : group.members,
      numbering =
        !group.structural && !originals.has(group.id)
          ? host.retainedNumbering(group.numbering, members)
          : group.numbering;
    return { ...group, members, numbering };
  });
}
