// SPDX-License-Identifier: MPL-2.0
// Shape predicates only: these do not certify ownership or a stored schema.
export const isUnknownArray: (value: unknown) => value is readonly unknown[] =
  Array.isArray;
export function isStringArray(value: unknown): value is readonly string[] {
  return isUnknownArray(value) && value.every((id) => typeof id === "string");
}
export function isRecord(
  value: unknown,
): value is Readonly<Record<string, unknown>> {
  return value !== null && typeof value === "object" && !isUnknownArray(value);
}
export function isSafeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value);
}

// Property inspection for legacy clipboard/format inputs. Arrays are intentionally
// included here; dictionary admission must use isRecord instead. Neither helper
// certifies a complete stored schema or changes the caller's rejection policy.
export function objectProperties(
  value: unknown,
): Readonly<Record<string, unknown>> {
  return value !== null && typeof value === "object"
    ? (value as Readonly<Record<string, unknown>>)
    : {};
}
