// SPDX-License-Identifier: MPL-2.0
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
  blocks: BlockId[];
  boundaries: DisplayBoundary[];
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
