// SPDX-License-Identifier: MPL-2.0
import { compactIdentities } from "../text/identity-spans.js";
import type { CompactedIdentities } from "../text/identity-spans.js";
import { identities } from "../text/pieces.js";
import type { CharacterId, Piece } from "../types/text.js";
import type { NonEmpty } from "../types/content.js";

type IdentityUndoHeader =
  | { readonly kind: "delete" }
  | {
      readonly kind: "formatActive";
      readonly contribution: string;
      readonly active: boolean;
    };
// Empty expanded identity lists remain valid for internal inverse payloads;
// authored deletion commands use their separate nonempty contract.
export type ExpandedIdentityUndo = IdentityUndoHeader & {
  readonly ids: readonly string[];
  readonly idSpans?: never;
};
export type CompressedIdentityUndo = IdentityUndoHeader & {
  readonly idSpans: NonEmpty<Piece>;
  readonly ids?: never;
};
export type CompactIdentityResult<T extends ExpandedIdentityUndo> =
  T extends ExpandedIdentityUndo
    ? Omit<T, "ids" | "idSpans"> & CompactedIdentities<T["ids"][number]>
    : never;
export type ExpandedIdentityResult<T extends CompressedIdentityUndo> =
  T extends CompressedIdentityUndo
    ? Omit<T, "ids" | "idSpans"> & {
        readonly ids: readonly CharacterId[];
        readonly idSpans?: never;
      }
    : never;

// Preserve each caller's origin/ownership metadata and kind relationships. The
// legacy recursive dispatcher still owns the complete inverse-command grammar.
export function compactIdentityUndo<T extends ExpandedIdentityUndo>(
  intent: T,
): CompactIdentityResult<T>;
export function compactIdentityUndo(intent: ExpandedIdentityUndo) {
  const { ids, ...rest } = intent;
  return {
    ...rest,
    ...compactIdentities(ids, { unordered: intent.kind === "formatActive" }),
  };
}
export function expandIdentityUndo<T extends CompressedIdentityUndo>(
  intent: T,
): ExpandedIdentityResult<T>;
export function expandIdentityUndo(intent: CompressedIdentityUndo) {
  const { idSpans, ...rest } = intent;
  return { ...rest, ids: [...identities(idSpans)] };
}
