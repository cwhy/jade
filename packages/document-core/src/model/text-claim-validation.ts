// SPDX-License-Identifier: MPL-2.0
import { identities } from "../text/pieces.js";
import { validateIdentitySpans } from "../text/identity-spans.js";
import type { BackingRuns, LocationIndex } from "../types/text.js";

export interface TextClaimStorageRead {
  readonly textClaims?: unknown;
  readonly textMasks?: unknown;
  readonly deleted: Readonly<Record<string, unknown>>;
  readonly runs: BackingRuns;
}
function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function strings(value: unknown): value is readonly string[] {
  return (
    Array.isArray(value) && value.every((id: unknown) => typeof id === "string")
  );
}
function restoredIdentities(
  state: TextClaimStorageRead,
  input: unknown,
  result: string[],
): void {
  if (!record(input)) throw Error("Invalid physical text restoration");
  if (input.kind === "batch") {
    if (!Array.isArray(input.intents))
      throw Error("Invalid physical text restoration");
    const children: readonly unknown[] = input.intents;
    for (const child of children) restoredIdentities(state, child, result);
    return;
  }
  if (
    input.kind !== "insert" ||
    !Array.isArray(input.pieces) ||
    typeof input.erasure !== "string" ||
    !input.erasure ||
    typeof input.restore !== "string" ||
    !input.restore
  )
    throw Error("Invalid physical text restoration");
  const pieces: readonly unknown[] = input.pieces;
  // Empty historical restoration batches/piece arrays remain harmless no-ops.
  // Nonempty slices must name real backing characters with numeric bounds.
  if (!pieces.length) return;
  validateIdentitySpans(state, pieces);
  for (const id of identities(pieces)) {
    if (state.deleted[id] !== input.restore)
      throw Error("Physical deletion ownership mismatch");
    result.push(id);
  }
}
// Validate this ledger's visibility/ownership contract only. In particular, this
// is not a certificate for the complete persisted inverse or its anchor payload.
export function reviewTextClaimStorage<S extends TextClaimStorageRead>(
  state: S,
  locations: (state: S) => Pick<LocationIndex, "has">,
): void {
  if (!record(state.textClaims) || !record(state.textMasks))
    throw Error("Missing text visibility ledger");
  const claims: {
    readonly active: boolean;
    readonly ids: readonly string[];
  }[] = [];
  for (const [id, entry] of Object.entries(state.textClaims)) {
    if (
      !record(entry) ||
      entry.id !== id ||
      typeof entry.active !== "boolean" ||
      !strings(entry.ids) ||
      new Set(entry.ids).size !== entry.ids.length
    )
      throw Error("Invalid text deletion claim");
    claims.push({ active: entry.active, ids: entry.ids });
  }
  const masked = new Set<string>(),
    active = new Set<string>(),
    live = locations(state);
  for (const claim of claims)
    if (claim.active)
      for (const id of claim.ids) {
        active.add(id);
        if (live.has(id)) throw Error("Active deletion claim has visible text");
      }
  for (const mask of Object.values(state.textMasks)) {
    if (
      !record(mask) ||
      !strings(mask.ids) ||
      !record(mask.inverse) ||
      mask.inverse.kind !== "batch"
    )
      throw Error("Invalid text mask");
    const ids = mask.ids;
    const restored: string[] = [];
    restoredIdentities(state, mask.inverse, restored);
    if (
      restored.length !== ids.length ||
      restored.some((id, i) => id !== ids[i])
    )
      throw Error("Text mask identities mismatch");
    for (const id of ids) {
      if (masked.has(id) || !state.deleted[id] || !active.has(id))
        throw Error("Text mask ownership mismatch");
      masked.add(id);
    }
  }
}
