// SPDX-License-Identifier: MPL-2.0
import type { BlockId, CharacterId } from "./text.js";
import type { StableGap } from "./selection.js";
// Read capability shared by retained-content consumers, not a complete node schema.
export interface ContentRetirement {
  readonly clearedBy?: string;
  readonly structureDeletedBy?: string;
  readonly richRetiredBy?: string;
}
export type RetainedTarget =
  | { readonly kind: "block"; readonly block: BlockId }
  | { readonly kind: "gap"; readonly gap: StableGap }
  | { readonly kind: "list-family"; readonly family: string }
  | { readonly kind: "join"; readonly boundary: string };
// This is a dependency query, not the full public command union. Lifecycle
// commands and batches delegate their checks to their own/child execution paths.
export type RetainedAccess =
  | { readonly kind: "deferred" }
  | {
      readonly kind: "inspect";
      readonly targets: readonly RetainedTarget[];
      readonly characters: readonly CharacterId[];
    };
