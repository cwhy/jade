// SPDX-License-Identifier: MPL-2.0
// A read capability, not a complete retained conversion/node schema. Stored
// references remain unknown until their shape has been checked on each hop.
export interface LanguageOwnerRecord {
  readonly languageSource?: unknown;
  readonly type?: unknown;
  readonly target?: unknown;
}
export interface LanguageOwnerReadPort<S, R extends LanguageOwnerRecord> {
  block(state: S, id: string): R | undefined;
  conversion(state: S, id: string): R | undefined;
  fail(message: string): never;
}
interface SourceReference {
  readonly kind: "block" | "conversion";
  readonly id: string;
}
function assertReference(
  input: unknown,
  host: { fail(message: string): never },
): asserts input is SourceReference {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    !Object.keys(input).every((key) => key === "kind" || key === "id") ||
    !("id" in input) ||
    typeof input.id !== "string" ||
    !("kind" in input) ||
    (input.kind !== "block" && input.kind !== "conversion")
  )
    host.fail("Invalid language source");
}
export function resolveLanguageOwner<S, R extends LanguageOwnerRecord>(
  state: S,
  record: R,
  host: LanguageOwnerReadPort<S, R>,
): R {
  const seen = new Set<string>();
  while (record.languageSource) {
    const ref = record.languageSource;
    assertReference(ref, host);
    const key = ref.kind + ":" + ref.id;
    if (seen.has(key)) host.fail("Cyclic language source");
    seen.add(key);
    const next =
      ref.kind === "block"
        ? host.block(state, ref.id)
        : host.conversion(state, ref.id);
    if (
      !next ||
      (ref.kind === "block" ? next.type !== "code" : next.target !== "code")
    )
      host.fail("Missing language source");
    record = next;
  }
  return record;
}
