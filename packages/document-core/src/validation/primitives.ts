// SPDX-License-Identifier: MPL-2.0
// Shape predicates only: these do not certify ownership or a stored schema.
export const isUnknownArray: (value: unknown) => value is readonly unknown[] =
  Array.isArray;
export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !isUnknownArray(value);
}
export function isSafeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value);
}
