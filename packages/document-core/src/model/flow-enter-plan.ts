// SPDX-License-Identifier: MPL-2.0
import type { FlowRegion } from "./flow-regions.js";
import type { BoundaryPartitionFamily } from "./boundary-repartition-plan.js";
import type { TextPoint } from "../types/selection.js";
import type { BlockId } from "../types/text.js";

interface EnterFamily extends Pick<BoundaryPartitionFamily, "order" | "cuts"> {
  readonly layout: { readonly blocks: readonly BlockId[] };
}
export interface FlowEnterPlan {
  readonly localIndex: number;
  readonly globalIndex: number;
}
interface EnterOrdering {
  absolute(marker: string): number;
  // Compare an existing marker with the newly remembered Enter marker.
  compare(marker: string): number;
  fail(message: string): Error;
}

// Local placement order and retained text order are separate. Plan both before
// inserting the cut, using the same remembered-marker tie break as replay.
export function planFlowEnter(
  family: EnterFamily,
  region: FlowRegion,
  at: TextPoint,
  position: number,
  { absolute, compare, fail }: EnterOrdering,
): FlowEnterPlan {
  const cut = (id: string | undefined) => {
    const value = id === undefined ? undefined : family.cuts[id];
    if (!value) throw fail("Flow cut is unavailable");
    return value;
  };
  const active = region.order.filter((id) => id !== "home" && cut(id).active);
  const part = region.layout.blocks.indexOf(at.block);
  if (part < 0) throw fail("Flow Enter left its placement region");
  const previous = part ? active[part - 1] : null;
  const next = active[part] ?? null;
  let lo = previous ? region.order.indexOf(previous) + 1 : 0;
  let hi = next ? region.order.indexOf(next) : region.order.length;
  const home = region.order.indexOf("home");
  const beforeHome =
    region.kind === "list" &&
    (part < region.layout.home ||
      (part === region.layout.home && at.offset === 0));
  if (beforeHome) hi = Math.min(hi, home);
  else lo = Math.max(lo, home + 1);
  let localIndex = lo;
  while (localIndex < hi) {
    const marker = cut(region.order[localIndex]).marker;
    const offset = absolute(marker);
    if (offset > position || (offset === position && compare(marker) > 0))
      break;
    localIndex++;
  }
  // Find the next retained cut without allocating a suffix array.
  let after: string | undefined;
  for (let i = localIndex; i < region.order.length; i++) {
    const id = region.order[i];
    if (id !== "home") {
      after = id;
      break;
    }
  }
  const globalPart = family.layout.blocks.indexOf(region.source);
  const globalActive = family.order.filter(
    (id) => id !== "home" && cut(id).active,
  );
  const end = globalActive[globalPart + region.layout.blocks.length - 1];
  return {
    localIndex,
    globalIndex: after
      ? family.order.indexOf(after)
      : end
        ? family.order.indexOf(end)
        : family.order.length,
  };
}
