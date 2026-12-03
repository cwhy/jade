// SPDX-License-Identifier: MPL-2.0
// Index ownership by backing-run intervals, never by one object per character.
// Only transitively certified checkpoints may cache an index. A frozen root
// alone says nothing about whether its nested owners can change.
import { isImmutable } from "../model/immutable.js";
import { characterAddress } from "./identity.js";
import type {
  BackingRuns,
  LocationIndex,
  OwnershipRange,
  RunId,
  TextOwnershipState,
} from "../types/text.js";
import { readPieces } from "./pieces.js";
const cached = new WeakMap<TextOwnershipState, LocationIndex>();
export function locations(state: TextOwnershipState): LocationIndex {
  const prior = cached.get(state);
  if (prior) return prior;
  const runs = ownershipRanges(state);
  const result = locationsFromRanges(runs, state.runs);
  if (isImmutable(state)) cached.set(state, result);
  return result;
}
export function ownershipRanges(
  state: TextOwnershipState,
): Map<RunId, OwnershipRange[]> {
  const runs = new Map<RunId, OwnershipRange[]>();
  for (const n of Object.values(state.nodes)) {
    if (!n.live || !n.text) continue;
    const replica = state.replicas[n.text];
    if (!replica) throw Error("Missing live text replica");
    let offset = 0;
    for (const p of replica.pieces) {
      if (!runs.has(p.run)) runs.set(p.run, []);
      runs.get(p.run)!.push({ ...p, block: n.id, offset });
      offset += p.length;
    }
  }
  for (const ranges of runs.values()) checkRanges(ranges);
  return runs;
}
export function checkRanges(ranges: OwnershipRange[]) {
  ranges.sort((a, b) => a.from - b.from);
  for (let i = 1; i < ranges.length; i++)
    if (ranges[i - 1]!.from + ranges[i - 1]!.length > ranges[i]!.from)
      throw Error("Character has two live owners");
}
export function locationsFromRanges(
  runs: ReadonlyMap<RunId, readonly OwnershipRange[]>,
  backingRuns: BackingRuns,
): LocationIndex {
  return {
    has(id: unknown) {
      return Boolean(this.get(id));
    },
    get(id: unknown) {
      const address = characterAddress(id);
      if (!address) return undefined;
      const { run, from: at } = address,
        ranges = runs.get(run);
      if (!ranges) return undefined;
      let lo = 0,
        hi = ranges.length - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1,
          p = ranges[mid]!;
        if (at < p.from) hi = mid - 1;
        else if (at >= p.from + p.length) lo = mid + 1;
        else
          return {
            block: p.block,
            offset: p.offset + at - p.from,
            atom: readPieces(backingRuns, [{ run, from: at, length: 1 }])[0]!,
          };
      }
    },
  };
}
