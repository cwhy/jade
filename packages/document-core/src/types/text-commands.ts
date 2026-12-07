// SPDX-License-Identifier: MPL-2.0
import type { StableGap } from "./selection.js";
import type { CharacterId, Piece } from "./text.js";
import type { NonEmpty } from "./content.js";
// Authored plain-text edits only. Restoration and rich-text insertion have
// additional payloads and are deliberately not claimed by this contract.
export interface PlainTextInsert<G extends StableGap = StableGap> {
  readonly kind: "insert";
  readonly at: G;
  readonly text: string;
  readonly marks: readonly [];
}
export interface DeleteCharacters extends TextDeletionClaim {
  readonly ids: NonEmpty<CharacterId>;
}

export type TextDeleteDirection = "backward" | "forward";

// A deletion contribution may be empty after filtering unknown identities. Its
// activity is independent of the physical restoration masks it currently needs.
export interface TextDeletionClaim {
  readonly kind: "delete";
  readonly ids: readonly CharacterId[];
}
export interface TextClaimActivation {
  readonly kind: "textClaimActive";
  readonly claim: string;
  readonly active: boolean;
}
// Physical removal restores retained pieces at their owned erasure boundaries.
// This grammar is internal; it is not an authored plain-text insertion command.
export interface PhysicalTextRestore {
  readonly kind: "insert";
  readonly at: StableGap;
  readonly pieces: readonly Piece[];
  readonly erasure: string;
  readonly restore: string;
}
export interface PhysicalTextRestoreBatch {
  readonly kind: "batch";
  readonly intents: readonly (PhysicalTextRestore | PhysicalTextRestoreBatch)[];
}
