// SPDX-License-Identifier: MPL-2.0
import {
  isUnknownArray as array,
  isRecord as record,
  isSafeInteger as integer,
} from "../validation/primitives.js";
// Only the shared boundary ledger is reviewed here. Unknown records do not gain
// a complete document/replica certificate after this void-returning check.
export interface BoundaryStorageRead {
  readonly nodes: Readonly<Record<string, unknown>>;
  readonly replicas: Readonly<Record<string, unknown>>;
  readonly boundaries: unknown;
  readonly boundaryOrder: unknown;
  readonly cutLinks: unknown;
  readonly erasures: unknown;
}
export function validateBoundaryLedger(
  state: BoundaryStorageRead,
  emptyCandidates: readonly unknown[] = Object.values(state.nodes),
): void {
  const { boundaries, boundaryOrder, cutLinks, erasures } = state;
  if (
    !array(boundaryOrder) ||
    !array(cutLinks) ||
    !record(boundaries) ||
    !record(erasures)
  )
    throw Error("Invalid shared cut index");
  for (const node of emptyCandidates) {
    if (!record(node)) throw Error("Invalid structural boundary node");
    const replica =
      typeof node.text === "string" ? state.replicas[node.text] : undefined;
    if (
      node.live &&
      record(replica) &&
      replica.length === 0 &&
      !boundaries[`${node.text}:empty`]
    )
      throw Error("Empty text has no structural boundary");
  }
  if (Object.keys(boundaries).length !== boundaryOrder.length)
    throw Error("Invalid structural boundary ordinal count");
  for (const [id, cut] of Object.entries(boundaries)) {
    if (!record(cut) || typeof cut.block !== "string")
      throw Error("Invalid structural boundary");
    const node = state.nodes[cut.block],
      replica =
        record(node) && typeof node.text === "string"
          ? state.replicas[node.text]
          : undefined;
    const retired =
      !!cut.retiredBy &&
      record(node) &&
      node.live === false &&
      node.retiredBy === cut.retiredBy &&
      record(replica) &&
      replica.retired === true;
    if (
      !record(node) ||
      (!node.live && !retired) ||
      (node.live && cut.retiredBy) ||
      !record(replica) ||
      !integer(replica.length) ||
      !integer(cut.offset) ||
      cut.offset < 0 ||
      cut.offset > replica.length ||
      !integer(cut.ordinal) ||
      boundaryOrder[cut.ordinal] !== id ||
      "erased" in cut
    )
      throw Error("Invalid structural boundary");
  }
  // Earlier references and increasing ordinals rule out cyclic/duplicate chains.
  // Prefix maxima bound every erasure without rewalking shared membership.
  const maxima: number[] = [];
  for (const [id, link] of cutLinks.entries()) {
    if (!record(link)) throw Error("Invalid cut membership link");
    const prev = link.previous;
    if (
      (prev !== null && (!integer(prev) || prev < 0 || prev >= id)) ||
      !integer(link.ordinal) ||
      link.ordinal < 0 ||
      link.ordinal >= boundaryOrder.length ||
      !integer(link.at) ||
      link.at < 0
    )
      throw Error("Invalid cut membership link");
    let prefix = 0;
    if (prev !== null) {
      const previous = cutLinks[prev],
        maximum = maxima[prev];
      if (
        !record(previous) ||
        !integer(previous.ordinal) ||
        previous.ordinal >= link.ordinal
      )
        throw Error("Cut membership order must increase");
      if (maximum === undefined) throw Error("Invalid cut membership link");
      prefix = maximum;
    }
    maxima.push(Math.max(link.at, prefix));
  }
  for (const [key, entry] of Object.entries(erasures)) {
    if (!boundaries[key]) throw Error("Missing erasure start");
    if (
      !record(entry) ||
      !integer(entry.length) ||
      entry.length < 1 ||
      !integer(entry.head) ||
      entry.head < 0 ||
      entry.head >= cutLinks.length
    )
      throw Error("Invalid erasure head/offset");
    const maximum = maxima[entry.head];
    if (maximum === undefined || maximum > entry.length)
      throw Error("Invalid erasure head/offset");
  }
}
