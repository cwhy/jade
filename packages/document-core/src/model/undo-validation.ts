// SPDX-License-Identifier: MPL-2.0
import { validateIdentitySpans } from "../text/identity-spans.js";
import type { BackingRuns } from "../types/text.js";

// This capability checks storage-specific fields, not the complete inverse
// grammar. Inverses remain unknown even after validation; admission owns execution.
export interface UndoStorageState {
  readonly epoch: number;
  readonly runs: BackingRuns;
  readonly effects: Readonly<
    Record<
      string,
      {
        readonly inverse?: unknown;
        readonly retiredByRestore?: unknown;
      }
    >
  >;
}
export function validateUndoStorage(state: UndoStorageState): void {
  function check(input: unknown): void {
    if (!input || typeof input !== "object") return;
    if ("kind" in input && input.kind === "batch") {
      if (!("intents" in input) || !Array.isArray(input.intents))
        throw Error("Invalid stored Undo batch");
      const children: readonly unknown[] = input.intents;
      children.forEach(check);
      return;
    }
    if (!("idSpans" in input) || input.idSpans === undefined) return;
    if (
      !("kind" in input) ||
      (input.kind !== "delete" && input.kind !== "formatActive") ||
      ("ids" in input && input.ids !== undefined) ||
      !Array.isArray(input.idSpans) ||
      !input.idSpans.length
    )
      throw Error("Invalid stored Undo identities");
    try {
      validateIdentitySpans(state, input.idSpans);
    } catch (error) {
      throw Error("Invalid stored Undo identity span", { cause: error });
    }
  }
  for (const effect of Object.values(state.effects)) {
    const retired = effect.retiredByRestore;
    if (
      retired !== undefined &&
      (typeof retired !== "number" ||
        !Number.isSafeInteger(retired) ||
        retired < 1 ||
        retired > state.epoch)
    )
      throw Error("Invalid retired Undo epoch");
    check(effect.inverse);
  }
}
