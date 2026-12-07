// SPDX-License-Identifier: MPL-2.0
import type { StableGap } from "./selection.js";
import type { CharacterId } from "./text.js";
import type { NonEmpty } from "./content.js";
// Authored plain-text edits only. Restoration and rich-text insertion have
// additional payloads and are deliberately not claimed by this contract.
export interface PlainTextInsert<G extends StableGap = StableGap> {
  readonly kind: "insert";
  readonly at: G;
  readonly text: string;
  readonly marks: readonly [];
}
export interface DeleteCharacters {
  readonly kind: "delete";
  readonly ids: NonEmpty<CharacterId>;
}

export type TextDeleteDirection = "backward" | "forward";
