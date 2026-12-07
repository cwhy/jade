// SPDX-License-Identifier: MPL-2.0
import type { AdjacentBirth } from "./adjacent-creation-state.js";
import type { CreationContentRecord } from "./creation-content.js";
import type { CreationVisibilityRead } from "./creation-visibility.js";

type StoredCreation = CreationContentRecord<NonNullable<unknown>>;
// Only the new source batch envelope is known. Its captured steps remain opaque.
export type PendingAttachedBirth = Omit<
  Extract<
    StoredCreation,
    { readonly kind?: never; readonly contentInverse: null }
  >,
  "active"
> &
  Pick<AdjacentBirth, "sourceApplied" | "holds"> & {
    readonly sourceInverse: {
      readonly kind: "batch";
      readonly intents: readonly unknown[];
    };
  };

export interface CreationRegistrationTables {
  nodes: Record<string, CreationVisibilityRead["nodes"][string]>;
  creations: Record<string, StoredCreation>;
}
interface CreationRegistrationRead {
  readonly nodes: Readonly<CreationRegistrationTables["nodes"]>;
  readonly creations: Readonly<Record<string, unknown>>;
}
interface CreationRegistrationHost {
  write<Field extends keyof CreationRegistrationTables>(
    field: Field,
  ): CreationRegistrationTables[Field];
}

export function registerCreation(
  state: CreationRegistrationRead,
  record: AdjacentBirth | PendingAttachedBirth,
  { write }: CreationRegistrationHost,
): void {
  if (state.creations[record.id]) throw Error("Reused creation identity");
  write("creations")[record.id] = { ...record, active: true };
  for (const id of record.members) {
    const nodes = write("nodes");
    const member = state.nodes[id];
    if (!member) throw Error("Created member is unavailable");
    nodes[id] = { ...member, creation: record.id };
  }
}
