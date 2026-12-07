// SPDX-License-Identifier: MPL-2.0
import type { DocumentTopologyNode } from "../types/document.js";
import type { BlockId, Replica } from "../types/text.js";
import type { StructuralBoundary } from "./boundary-recording.js";
type VisibilityNode = DocumentTopologyNode & {
  readonly creation?: string;
  readonly creationHidden?: string;
  readonly retiredBy?: string;
};
interface VisibilityTables {
  nodes: Record<string, VisibilityNode>;
  replicas: Record<string, Replica>;
  boundaries: Record<string, StructuralBoundary>;
}
export interface CreationVisibilityRead {
  readonly nodes: Readonly<VisibilityTables["nodes"]>;
  readonly replicas: Readonly<VisibilityTables["replicas"]>;
  readonly boundaries: Readonly<VisibilityTables["boundaries"]>;
}
export interface CreationVisibilityHost {
  write<K extends keyof VisibilityTables>(field: K): VisibilityTables[K];
}
// A derived projection over admitted creation ownership. Unchanged visibility
// must not clone tables or invalidate immutable node/replica caches.
export function setCreationVisibility(
  state: CreationVisibilityRead,
  id: BlockId,
  live: boolean,
  { write }: CreationVisibilityHost,
): void {
  const current = state.nodes[id];
  if (!current) throw Error("Created visibility target is unavailable");
  if (
    current.live === live &&
    (live
      ? !current.creationHidden
      : current.creationHidden === current.creation)
  )
    return;
  const retirement = live ? undefined : current.creation;
  if (!live && retirement === undefined)
    throw Error("Created visibility ownership is unavailable");
  const next = { ...current, live };
  if (retirement === undefined) {
    delete next.creationHidden;
    delete next.retiredBy;
  } else {
    next.creationHidden = retirement;
    next.retiredBy = retirement;
  }
  write("nodes")[id] = next;
  if (next.text) {
    const replica = state.replicas[next.text];
    if (!replica) throw Error("Created visibility replica is unavailable");
    write("replicas")[next.text] = { ...replica, retired: !live };
  }
  for (const [key, boundary] of Object.entries(state.boundaries)) {
    if (boundary.block !== id) continue;
    const marker = { ...boundary };
    if (retirement === undefined) delete marker.retiredBy;
    else marker.retiredBy = retirement;
    write("boundaries")[key] = marker;
  }
}
