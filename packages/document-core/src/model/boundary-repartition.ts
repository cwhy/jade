// SPDX-License-Identifier: MPL-2.0
import { preceding } from "./boundary-order-query.js";
import { indexPartitionText } from "./partition-text-index.js";
import type { PartitionTextRead } from "./partition-text-index.js";
import type {
  BoundaryRecordingRead,
  BoundaryRecordingWrite,
} from "./boundary-recording.js";
import type { BoundaryRepartitionPlan } from "./boundary-repartition-plan.js";
import type { DocumentTopology } from "../types/document.js";
import type { BlockId } from "../types/text.js";
import type { NonEmpty } from "../types/content.js";
type RepartitionRead = BoundaryRecordingRead &
  PartitionTextRead &
  DocumentTopology;
// Reassign only markers belonging to the source layout. Retained side witnesses
// constrain coincident cuts; all updates use the caller's staged marker table.
export function repartitionRecordedBoundaries(
  state: RepartitionRead,
  sources: NonEmpty<BlockId>,
  destinations: BoundaryRepartitionPlan["segments"],
  splitCut: string | null,
  listCuts: BoundaryRepartitionPlan["markers"],
  write: BoundaryRecordingWrite<"boundaries">,
): void {
  const index = indexPartitionText(
    state,
    sources,
    (id) => {
      const node = state.nodes[id];
      if (!node) throw Error("Boundary partition source is unavailable");
      return node;
    },
    (message) => Error(message),
    "Boundary partition marker left its lineage",
  );
  const partitions = destinations.map((d) => ({
    block: d.block,
    length: d.pieces.reduce((n, p) => n + p.length, 0),
  }));
  if (partitions.reduce((sum, part) => sum + part.length, 0) !== index.total)
    throw Error("Boundary repartition must preserve text length");
  const earlier = preceding(
      state,
      splitCut ? state.boundaries[splitCut] : undefined,
    ),
    original = { ...state.boundaries };
  // Preserve first-match semantics if a legacy caller repeats a destination.
  const slots = new Map<BlockId, number>();
  for (const [i, d] of partitions.entries())
    if (!slots.has(d.block)) slots.set(d.block, i);
  for (const [id, cut] of Object.entries(state.boundaries)) {
    if (!index.has(cut.block)) continue;
    let offset = index.position(cut),
      low = 0,
      high = partitions.length - 1;
    for (const c of listCuts) {
      const side = cut.listAffinity?.[c.marker],
        prior = original[c.marker];
      if (
        !side ||
        !prior ||
        !index.has(prior.block) ||
        offset !== index.position(prior)
      )
        continue;
      const slot = slots.get(c.right) ?? -1;
      if (side === "right") low = Math.max(low, slot);
      else if (side === "left") high = Math.min(high, slot - 1);
    }
    if (low > high) throw Error("Contradictory retained list-cut affinity");
    for (const [i, destination] of partitions.entries()) {
      const { length } = destination;
      if (
        i >= low &&
        i <= high &&
        (offset < length ||
          (offset === length &&
            (i === high || (i === 0 && earlier.has(cut.ordinal)))) ||
          i === partitions.length - 1)
      ) {
        write("boundaries")[id] = { ...cut, block: destination.block, offset };
        break;
      }
      offset -= length;
    }
  }
}
