// SPDX-License-Identifier: MPL-2.0
// A private Undo payload names immutable backing characters, not visible offsets.
// Consecutive identities can share one descriptor without changing ownership.
export { validateUndoStorage } from "./undo-validation.js";
import { compactIdentityUndo, expandIdentityUndo } from "./undo-identities.js";
export function compactUndo(intent) {
  if (intent.kind === "batch")
    return { ...intent, intents: intent.intents.map(compactUndo) };
  if (
    !["delete", "formatActive"].includes(intent.kind) ||
    !Array.isArray(intent.ids)
  )
    return intent;
  return compactIdentityUndo(intent);
}
export function expandUndo(intent) {
  if (!["delete", "formatActive"].includes(intent.kind) || !intent.idSpans)
    return intent;
  return expandIdentityUndo(intent);
}
// Replace All is one owned text contribution. Its inserted runs can be removed
// by one semantic claim; executing one separate claim per match repeatedly
// rebuilds the same visibility ledger. Preserve origin-bearing inverses intact.
export function replacementUndo(intent) {
  if (intent.kind !== "batch") return intent;
  const output = [];
  for (const part of intent.intents) {
    const previous = output.at(-1);
    const plain = (i) =>
      i?.kind === "delete" &&
      Array.isArray(i.ids) &&
      Object.keys(i).every((k) => k === "kind" || k === "ids");
    if (plain(part) && plain(previous)) previous.ids.push(...part.ids);
    else
      output.push(plain(part) ? { kind: "delete", ids: [...part.ids] } : part);
  }
  return { ...intent, intents: output };
}
