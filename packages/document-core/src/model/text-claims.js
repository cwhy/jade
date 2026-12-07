// SPDX-License-Identifier: MPL-2.0
import { identities } from "../text/pieces.js";
import { locations } from "./locations.js";
// Semantic deletion membership is independent of the currently visible text.
// Physical masks retain the existing erasure/cut metadata and are caches of
// visibility transitions, never the authority for Undo ownership.
import {applyTextClaim} from "./text-claim-effects.js";
export function executeTextClaim(state, intent, action, host) {
  return applyTextClaim(state, intent, action, {...host, locations});
}
export function validateTextClaims(state) {
  if (!state.textClaims || !state.textMasks)
    throw Error("Missing text visibility ledger");
  for (const [id, c] of Object.entries(state.textClaims))
    if (
      c.id !== id ||
      typeof c.active !== "boolean" ||
      !Array.isArray(c.ids) ||
      new Set(c.ids).size !== c.ids.length ||
      c.ids.some((id) => typeof id !== "string")
    )
      throw Error("Invalid text deletion claim");
  const masked = new Set(),
    active = new Set(),
    live = locations(state);
  for (const c of Object.values(state.textClaims))
    if (c.active)
      for (const id of c.ids) {
        active.add(id);
        if (live.has(id)) throw Error("Active deletion claim has visible text");
      }
  for (const mask of Object.values(state.textMasks)) {
    if (!Array.isArray(mask.ids) || mask.inverse?.kind !== "batch")
      throw Error("Invalid text mask");
    const restored = [];
    function collect(i) {
      if (i.kind === "batch") i.intents.forEach(collect);
      else if (i.kind === "insert" && i.pieces && i.erasure && i.restore) {
        for (const id of identities(i.pieces)) {
          if (state.deleted[id] !== i.restore)
            throw Error("Physical deletion ownership mismatch");
          restored.push(id);
        }
      } else throw Error("Invalid physical text restoration");
    }
    collect(mask.inverse);
    if (JSON.stringify(restored) !== JSON.stringify(mask.ids))
      throw Error("Text mask identities mismatch");
    for (const id of mask.ids) {
      if (masked.has(id) || !state.deleted[id] || !active.has(id))
        throw Error("Text mask ownership mismatch");
      masked.add(id);
    }
  }
}
