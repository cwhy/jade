// SPDX-License-Identifier: MPL-2.0
import type { NonEmpty } from "../types/content.js";
// Certify cardinality without copying the array or changing its identity.
export function isNonEmpty<T>(values: readonly T[]): values is NonEmpty<T> {
  return values.length > 0;
}

// Preserve cardinality through a transformation without an unchecked result cast.
export function mapNonEmpty<T, R>(
  values: NonEmpty<T>,
  map: (value: T, index: number) => R,
): NonEmpty<R> {
  const [first, ...rest] = values;
  return [map(first, 0), ...rest.map((value, index) => map(value, index + 1))];
}
