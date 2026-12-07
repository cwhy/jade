// SPDX-License-Identifier: MPL-2.0
// Read capabilities for admitted erasure chains, not a complete stored schema.
export interface CutLink {
  readonly previous: number | null;
  readonly ordinal: number;
  readonly at: number;
}
export interface ErasureHead {
  readonly head: number | null;
}
export interface CutLinkRead {
  readonly cutLinks: readonly CutLink[];
}
export interface ErasureRead extends CutLinkRead {
  readonly erasures: Readonly<Record<string, ErasureHead>>;
}
export interface BoundaryOrderRead extends ErasureRead {
  readonly boundaries: Readonly<Record<string, { readonly ordinal: number }>>;
}
export type ErasedPosition = readonly [ordinal: number, offset: number];
function* reverseLinks(
  state: CutLinkRead,
  entry: ErasureHead,
): Generator<CutLink> {
  for (let id = entry.head; id !== null;) {
    const link = state.cutLinks[id];
    if (!link) throw Error("Cut membership link is unavailable");
    yield link;
    id = link.previous;
  }
}
export function members(
  state: CutLinkRead,
  entry: ErasureHead,
): readonly ErasedPosition[] {
  const result: ErasedPosition[] = [];
  for (const link of reverseLinks(state, entry))
    result.push([link.ordinal, link.at]);
  return result.reverse();
}
export function preceding(
  state: ErasureRead,
  divider: { readonly ordinal: number } | null | undefined,
): ReadonlySet<number> {
  const earlier = new Set<number>();
  if (!divider) return earlier;
  for (const entry of Object.values(state.erasures)) {
    const list = members(state, entry),
      match = list.find(([ordinal]) => ordinal === divider.ordinal);
    if (match)
      for (const [ordinal, at] of list) if (at < match[1]) earlier.add(ordinal);
  }
  return earlier;
}
export function compareErasedBoundaries(
  state: BoundaryOrderRead,
  a: string,
  b: string,
): number {
  let order = 0;
  const left = state.boundaries[a],
    right = state.boundaries[b];
  for (const entry of Object.values(state.erasures)) {
    let x: number | undefined, y: number | undefined;
    for (const { ordinal, at } of reverseLinks(state, entry)) {
      if (!left || !right)
        throw Error("Erased boundary identity is unavailable");
      // Last match while walking backward equals first match in forward order.
      // Do not stop early: every retained witness participates in consistency.
      if (ordinal === left.ordinal) x = at;
      if (ordinal === right.ordinal) y = at;
    }
    if (x === undefined || y === undefined || x === y) continue;
    const next = Math.sign(x - y);
    if (order && order !== next)
      throw Error("Contradictory erased boundary order");
    order = next;
  }
  return order;
}

// Resolve retained ordinals only at the read boundary; callers receive marker IDs.
export function erasureCuts(
  state: ErasureRead & { readonly boundaryOrder: readonly string[] },
  key: string,
): readonly (readonly [marker: string, offset: number])[] {
  const entry = state.erasures[key];
  if (!entry) return [];
  return members(state, entry).map(([ordinal, offset]) => {
    const marker = state.boundaryOrder[ordinal];
    if (marker === undefined)
      throw Error("Erasure marker identity is unavailable");
    return [marker, offset] as const;
  });
}
