// SPDX-License-Identifier: MPL-2.0
import { identities } from "../text/pieces.js";
import { isNonEmpty } from "../collections/non-empty.js";
import type { CharacterId, LocationIndex } from "../types/text.js";
import type { Contribution } from "../types/contribution.js";
import type {
  DeleteCharacters,
  TextDeletionClaim,
  TextClaimActivation,
  PhysicalTextRestoreBatch,
  PhysicalTextRestore,
} from "../types/text-commands.js";

export interface RetainedTextClaim extends Contribution {
  readonly ids: readonly CharacterId[];
}
export interface TextVisibilityMask {
  readonly ids: readonly CharacterId[];
  readonly inverse: PhysicalTextRestoreBatch;
}
export interface TextClaimTables {
  textClaims: Record<string, RetainedTextClaim>;
  textMasks: Record<string, TextVisibilityMask>;
}
export interface TextClaimState {
  readonly textClaims: Readonly<TextClaimTables["textClaims"]>;
  readonly textMasks: Readonly<TextClaimTables["textMasks"]>;
  readonly deleted: Readonly<Record<string, string | undefined>>;
}
export interface TextClaimPort<S> {
  locations(state: S): Pick<LocationIndex, "has">;
  write<K extends keyof TextClaimTables>(field: K): TextClaimTables[K];
  execute(inverse: PhysicalTextRestoreBatch, action: string): unknown;
  remove(input: DeleteCharacters, action: string): PhysicalTextRestoreBatch;
  fail(message: string): Error;
}
function restoredIdentities(
  input: PhysicalTextRestoreBatch | PhysicalTextRestore,
  result: CharacterId[],
): void {
  if (input.kind === "batch") {
    for (const child of input.intents) restoredIdentities(child, result);
  } else {
    for (const id of identities(input.pieces)) result.push(id);
  }
}
// Semantic claims survive independently of visibility. Masks are rebuildable
// caches; replay them in reverse physical order without changing claim ownership.
export function applyTextClaim<S extends TextClaimState>(
  state: S,
  intent: TextDeletionClaim | TextClaimActivation,
  action: string,
  host: TextClaimPort<S>,
): TextClaimActivation {
  let claim: RetainedTextClaim;
  if (intent.kind === "textClaimActive") {
    const existing = state.textClaims[intent.claim];
    if (
      !existing ||
      typeof intent.active !== "boolean" ||
      existing.active === intent.active
    )
      throw host.fail("Text deletion activity changed");
    claim = existing;
    host.write("textClaims")[intent.claim] = {
      ...existing,
      active: intent.active,
    };
  } else {
    if (state.textClaims[action])
      throw host.fail("Text deletion identity reused");
    const live = host.locations(state);
    claim = {
      id: action,
      ids: intent.ids.filter((id) => live.has(id) || state.deleted[id]),
      active: true,
    };
    host.write("textClaims")[action] = claim;
  }
  const target = new Set(claim.ids),
    affected = new Set(target);
  const expanded: [string, TextVisibilityMask][] = [];
  // Selection uses the original target, not the expanding set: unrelated masks
  // must not acquire this contribution's restoration affiliation.
  for (const [key, mask] of Object.entries(state.textMasks)) {
    if (!mask.ids.some((id) => target.has(id))) continue;
    expanded.push([key, mask]);
    for (const id of mask.ids) affected.add(id);
  }
  for (const [key, mask] of expanded.toReversed()) {
    host.execute(mask.inverse, `${action}:unmask:${key}`);
    delete host.write("textMasks")[key];
  }
  const hidden = new Set<CharacterId>();
  for (const entry of Object.values(state.textClaims))
    if (entry.active)
      for (const id of entry.ids) if (affected.has(id)) hidden.add(id);
  const hiddenIds = [...hidden];
  if (isNonEmpty(hiddenIds)) {
    const key = `${action}:mask`,
      inverse = host.remove({ kind: "delete", ids: hiddenIds }, key);
    const ids: CharacterId[] = [];
    restoredIdentities(inverse, ids);
    if (ids.length) host.write("textMasks")[key] = { ids, inverse };
  }
  return {
    kind: "textClaimActive",
    claim: intent.kind === "textClaimActive" ? intent.claim : action,
    active: intent.kind === "textClaimActive" ? !intent.active : false,
  };
}
