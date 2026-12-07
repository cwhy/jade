// SPDX-License-Identifier: MPL-2.0
import type { BlockId, ReplicaId } from "../types/text.js";
import type { ContentRetirement } from "../types/retained.js";
export interface PresentationSourceNode extends ContentRetirement {
  readonly live: boolean;
  readonly retiredBy?: string;
  readonly text?: ReplicaId;
}
export interface SourceLifecycleState {
  readonly nodes: Readonly<Record<string, PresentationSourceNode>>;
  readonly replicas: Readonly<Record<string, { readonly retired: boolean }>>;
}
interface SourceExtent {
  readonly extent: { readonly source: BlockId };
}
export type PresentationRecord = {
  readonly parent: BlockId;
  readonly active: boolean;
} & (
  | {
      readonly windows: readonly { readonly source: BlockId }[];
      readonly left?: never;
      readonly right?: never;
    }
  | {
      readonly windows?: never;
      readonly left: SourceExtent;
      readonly right: SourceExtent;
    }
);
// Presentation follows certified source retirement; it never owns retirement.
// A dead physical join source is not retired and retains its ordinary rules.
export function sourceRecordRetired(
  state: SourceLifecycleState,
  record: PresentationRecord,
): boolean {
  const roots = record.windows?.map((w) => w.source) || [
    record.left?.extent?.source,
    record.right?.extent?.source,
  ];
  let retired = false;
  for (const id of new Set([record.parent, ...roots])) {
    const node = id === undefined ? undefined : state.nodes[id];
    if (!node) throw Error("Missing retained presentation source");
    // Rich retirement has its own projection rules; it is intentionally excluded.
    const token = node.clearedBy || node.structureDeletedBy;
    if (!token) continue;
    if (
      node.live ||
      node.retiredBy !== token ||
      (node.text && !state.replicas[node.text]?.retired)
    )
      throw Error("Invalid presentation source retirement");
    retired = true;
  }
  return retired;
}
export interface PresentationState<
  C extends PresentationRecord,
  J extends PresentationRecord,
> extends SourceLifecycleState {
  readonly root: BlockId;
  readonly nodes: Readonly<
    Record<
      string,
      PresentationSourceNode & {
        readonly textConversions?: readonly C[];
        readonly displayJoins?: readonly J[];
      }
    >
  >;
}
export function cellPresentationWitness<
  C extends PresentationRecord,
  J extends PresentationRecord,
>(
  state: PresentationState<C, J>,
  cells: readonly BlockId[],
): { conversions: C[]; joins: J[] } | null {
  const parent = new Set(cells),
    root = state.nodes[state.root];
  if (!root) throw Error("Missing presentation root");
  const conversions = (root.textConversions || []).filter(
    (e) => parent.has(e.parent) && e.active && !sourceRecordRetired(state, e),
  );
  const joins = (root.displayJoins || []).filter(
    (e) => parent.has(e.parent) && e.active && !sourceRecordRetired(state, e),
  );
  return conversions.length || joins.length ? { conversions, joins } : null;
}
