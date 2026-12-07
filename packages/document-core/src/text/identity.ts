// SPDX-License-Identifier: MPL-2.0
import type { CharacterId, RunId } from "../types/text.js";
export interface CharacterAddress {
  run: RunId;
  from: number;
}
// One canonical decoder for backing identities. An offset counts code points.
export function characterAddress(id: unknown): CharacterAddress | undefined {
  if (typeof id !== "string") return undefined;
  const colon = id.lastIndexOf(":"),
    from = Number(id.slice(colon + 1));
  if (
    colon < 1 ||
    !Number.isSafeInteger(from) ||
    from < 0 ||
    String(from) !== id.slice(colon + 1)
  )
    return undefined;
  return { run: id.slice(0, colon) as RunId, from };
}
export function requireCharacterAddress(
  id: string,
  message: string,
): CharacterAddress {
  const address = characterAddress(id);
  if (!address) throw Error(message);
  return address;
}
// Internal constructor: callers iterate validated, bounded backing-run slices.
export function characterId(run: RunId, offset: number): CharacterId {
  return `${run}:${offset}` as CharacterId;
}

// Internal retained witnesses use already-admitted identities. Preserve their
// historical parsing behavior; untrusted identities use characterAddress above.
export const witnessCharacterAddress = (id: string) => {
  const at = id.lastIndexOf(":");
  return { run: id.slice(0, at) as RunId, offset: Number(id.slice(at + 1)) };
};
