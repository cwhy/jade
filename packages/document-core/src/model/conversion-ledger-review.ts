// SPDX-License-Identifier: MPL-2.0
import type { Contribution } from "../types/contribution.js";
// Stored inactive/retired records have a weaker contract than current commands.
// Only the envelope is certified here; semantic fields remain unknown until the
// existing lifecycle-specific reviewers admit them.
export interface StoredConversionEnvelope
  extends Contribution, Readonly<Record<string, unknown>> {}
export interface ConversionLedgerPort<S> {
  display(state: S): void;
  ledger(state: S): readonly unknown[];
  retired(state: S, entry: StoredConversionEnvelope): boolean;
  retainsList(state: S, entry: StoredConversionEnvelope): boolean;
  review(state: S, intent: Readonly<Record<string, unknown>>): void;
  scopes(entry: StoredConversionEnvelope): readonly unknown[];
  numbering(
    state: S,
    scope: unknown,
    numbering: unknown,
    windows: readonly unknown[],
  ): void;
  layout(state: S, parent: unknown): void;
  fail(message: string): never;
}
const fields = new Set([
  "kind",
  "parent",
  "target",
  "windows",
  "edges",
  "id",
  "active",
  "codeLanguages",
  "language",
  "scope",
  "origins",
  "listGroup",
  "numbering",
  "basis",
  "bases",
  "languageSource",
  "languageOrigins",
]);
function envelope(value: unknown): value is StoredConversionEnvelope {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).every((key) => fields.has(key)) &&
    "id" in value &&
    typeof value.id === "string" &&
    "active" in value &&
    typeof value.active === "boolean"
  );
}
export function reviewConversionLedger<S>(
  state: S,
  host: ConversionLedgerPort<S>,
): void {
  host.display(state);
  const ids = new Set<string>(),
    entries: StoredConversionEnvelope[] = [];
  for (const entry of host.ledger(state)) {
    if (!envelope(entry) || ids.has(entry.id))
      host.fail("invalid stored contribution");
    ids.add(entry.id);
    entries.push(entry);
    const {
      id,
      active,
      codeLanguages,
      language,
      listGroup,
      numbering,
      ...intent
    } = entry;
    if (entry.scope && typeof listGroup !== "string")
      host.fail("Missing list conversion group");
    if (active && !host.retired(state, entry)) host.review(state, intent);
  }
  const numbered = entries.filter(
    (entry) =>
      entry.numbering &&
      (!host.retired(state, entry) || host.retainsList(state, entry)),
  );
  if (numbered.length) {
    // Include inactive members exactly as before. A numbering witness belongs
    // to its whole group, not merely the currently displayed contributions.
    const groups = new Map<unknown, unknown[]>();
    for (const entry of entries) {
      const members = groups.get(entry.listGroup) || [];
      for (const value of [entry.windows].flat()) members.push(value);
      groups.set(entry.listGroup, members);
    }
    for (const entry of numbered)
      host.numbering(
        state,
        entry.scope,
        entry.numbering,
        // The legacy filter uses ===, under which NaN never matches itself.
        entry.listGroup !== entry.listGroup
          ? []
          : groups.get(entry.listGroup) || [],
      );
  }
  const parents = new Set(
    entries
      .filter(
        (entry) =>
          (entry.active &&
            !host.retired(state, entry) &&
            host.scopes(entry).length) ||
          host.retainsList(state, entry),
      )
      .map((entry) => entry.parent),
  );
  for (const parent of parents) host.layout(state, parent);
}

// Inactive display joins retain opaque edges. Envelope admission certifies only
// identity/activity/kind; current-source checks belong to the lifecycle reviewer.
export interface StoredDisplayJoinEnvelope
  extends Contribution, Readonly<Record<string, unknown>> {
  readonly kind: "displayJoin";
}
export interface DisplayLedgerPort<S> {
  entries(state: S): readonly unknown[];
  parentKind(state: S, parent: unknown): string | undefined;
  retired(state: S, entry: StoredDisplayJoinEnvelope): boolean;
  endpoints(state: S, entry: StoredDisplayJoinEnvelope): void;
}
function displayEnvelope(value: unknown): value is StoredDisplayJoinEnvelope {
  return (
    !!value &&
    (typeof value === "object" || typeof value === "function") &&
    Object.keys(value).sort().join(",") ===
      "active,id,kind,left,parent,right" &&
    "id" in value &&
    typeof value.id === "string" &&
    "active" in value &&
    typeof value.active === "boolean" &&
    "kind" in value &&
    value.kind === "displayJoin"
  );
}
export function reviewDisplayLedger<S>(
  state: S,
  host: DisplayLedgerPort<S>,
): void {
  const ids = new Set<string>();
  for (const entry of host.entries(state)) {
    if (
      !displayEnvelope(entry) ||
      ids.has(entry.id) ||
      !["doc", "cell"].includes(host.parentKind(state, entry.parent) ?? "")
    )
      throw Error("Invalid display boundary ledger");
    ids.add(entry.id);
    if (entry.active && !host.retired(state, entry))
      host.endpoints(state, entry);
  }
}
