// SPDX-License-Identifier: MPL-2.0
import { isImmutable } from "./immutable.js";
import { witnessCharacterAddress } from "../text/identity.js";
import type {
  BlockId,
  ReplicaId,
  RunId,
  Piece,
  Replica,
} from "../types/text.js";
import type { ContentRetirement, RetainedAccess } from "../types/retained.js";
export interface RetainedAccessNode extends ContentRetirement {
  readonly text?: ReplicaId;
}
export interface RetainedAccessState {
  readonly nodes: Readonly<Record<string, RetainedAccessNode>>;
  readonly replicas: Readonly<Record<string, Replica>>;
  readonly boundaries: Readonly<Record<string, { readonly block: BlockId }>>;
  readonly listFamilies: Readonly<Record<string, { readonly source: BlockId }>>;
  readonly listJoins: Readonly<
    Record<string, { readonly suspendedBy?: string }>
  >;
}
export function contentRetirement(node: ContentRetirement): string | undefined {
  return node.clearedBy || node.structureDeletedBy || node.richRetiredBy;
}
interface HiddenIndex {
  readonly dependencies: readonly (readonly [ReplicaId, Replica])[];
  readonly pieces: ReadonlyMap<RunId, readonly Piece[]>;
}
const hiddenCache = new WeakMap<RetainedAccessState["nodes"], HiddenIndex>();
function hiddenPieces(state: RetainedAccessState): HiddenIndex["pieces"] {
  const cached = isImmutable(state.nodes) && hiddenCache.get(state.nodes);
  if (
    cached &&
    cached.dependencies.every(([id, r]) => state.replicas[id] === r)
  )
    return cached.pieces;
  const dependencies: [ReplicaId, Replica][] = [],
    pieces = new Map<RunId, Piece[]>();
  for (const n of Object.values(state.nodes))
    if (contentRetirement(n) && n.text) {
      const replica = state.replicas[n.text];
      if (!replica) throw Error("Retained text replica is unavailable");
      dependencies.push([n.text, replica]);
      for (const p of replica.pieces) {
        const intervals = pieces.get(p.run);
        if (intervals) intervals.push(p);
        else pieces.set(p.run, [p]);
      }
    }
  // A frozen root is insufficient: certify the actual node and replica dependencies.
  if (isImmutable(state.nodes) && dependencies.every(([, r]) => isImmutable(r)))
    hiddenCache.set(state.nodes, { dependencies, pieces });
  return pieces;
}
export function assertRetainedAccess(
  state: RetainedAccessState,
  access: RetainedAccess,
  fail: (message: string) => Error,
): void {
  if (access.kind === "deferred") return;
  const blocked = (id: BlockId | undefined) =>
    id && state.nodes[id] && contentRetirement(state.nodes[id]);
  for (const target of access.targets) {
    let unavailable: string | undefined | false;
    switch (target.kind) {
      case "block":
        unavailable = blocked(target.block);
        break;
      case "gap":
        unavailable = blocked(
          target.gap.codec === 3
            ? state.boundaries[target.gap.boundary]?.block
            : state.replicas[target.gap.text]?.owner,
        );
        break;
      case "list-family":
        unavailable = blocked(state.listFamilies[target.family]?.source);
        break;
      case "join":
        unavailable = state.listJoins[target.boundary]?.suspendedBy;
        break;
      default: {
        const exhaustive: never = target;
        void exhaustive;
        throw Error("Unknown retained-content target");
      }
    }
    if (unavailable)
      throw fail(
        "Target content was cleared or structurally deleted; original action retained for recovery",
      );
  }
  if (access.characters.length) {
    const pieces = hiddenPieces(state);
    for (const id of access.characters) {
      const { run, offset } = witnessCharacterAddress(id);
      if (
        pieces
          .get(run)
          ?.some((p) => offset >= p.from && offset < p.from + p.length)
      )
        throw fail(
          "Target text was cleared or structurally deleted; original action retained for recovery",
        );
    }
  }
}
