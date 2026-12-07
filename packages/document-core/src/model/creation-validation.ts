// SPDX-License-Identifier: MPL-2.0
import {
  isRecord,
  isSafeInteger,
  isStringArray,
} from "../validation/primitives.js";

interface CreationOwnershipNode {
  readonly type: string;
  readonly live: boolean;
  readonly creation?: string;
  readonly creationHidden?: string;
}
export interface CreationOwnershipRead {
  readonly nodes: Readonly<Record<string, CreationOwnershipNode>>;
}
type CreationBoundaryReview<S> = (
  state: Readonly<S>,
  record: Readonly<Record<string, unknown>>,
) => void;
export interface CreationOwnershipReview<S extends CreationOwnershipRead> {
  readonly sourceEdge: CreationBoundaryReview<S>;
  readonly display: CreationBoundaryReview<S>;
  readonly container: CreationBoundaryReview<S>;
}

// Dictionary inspection leaves each stored entry unknown.
export function creationRecords(
  value: unknown,
): Readonly<Record<string, unknown>> {
  if (!isRecord(value)) throw Error("Missing creation registry");
  return value;
}

// Review ownership metadata and delegate retained boundary checks. Other stored
// fields, including the creation inverses, remain unknown.
export function reviewCreationOwnership<S extends CreationOwnershipRead>(
  state: S,
  records: Readonly<Record<string, unknown>>,
  host: CreationOwnershipReview<S>,
): void {
  for (const [key, record] of Object.entries(records)) {
    if (
      !isRecord(record) ||
      record.id !== key ||
      typeof record.active !== "boolean" ||
      !isStringArray(record.members) ||
      new Set(record.members).size !== record.members.length ||
      typeof record.root !== "string" ||
      !record.members.includes(record.root) ||
      !isStringArray(record.children) ||
      record.members.some((id) => state.nodes[id]?.creation !== key) ||
      typeof record.scope !== "string" ||
      !state.nodes[record.scope] ||
      typeof record.parent !== "string" ||
      !state.nodes[record.parent]
    )
      throw Error("Invalid creation ownership");
    if (
      record.kind !== undefined &&
      ((record.kind !== "paragraph" && record.kind !== "code") ||
        state.nodes[record.root]?.type !== record.kind ||
        record.children.length ||
        !isRecord(record.boundary) ||
        typeof record.boundary.anchor !== "string" ||
        (record.boundary.side !== "before" &&
          record.boundary.side !== "after") ||
        !isSafeInteger(record.acceptedAt))
    )
      throw Error("Invalid paragraph creation ownership");
    host.sourceEdge(state, record);
    host.display(state, record);
    host.container(state, record);
    if (
      record.members.some((id) => {
        const node = state.nodes[id];
        return node?.creationHidden && node.live;
      })
    )
      throw Error("Hidden creation is live");
  }
}
