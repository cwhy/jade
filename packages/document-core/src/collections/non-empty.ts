// SPDX-License-Identifier: MPL-2.0
import type { NonEmpty } from "../types/content.js";
// Certify cardinality without copying the array or changing its identity.
export function isNonEmpty<T>(values: readonly T[]): values is NonEmpty<T> {
  return values.length > 0;
}
