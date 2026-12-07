// SPDX-License-Identifier: MPL-2.0
import type { DocumentTopology } from "../types/document.js";
import type { BlockId } from "../types/text.js";
// Enter preserves non-list attachments as independent siblings. Nested lists
// have their own traversal/ownership rule and cannot be accepted as a suffix.
export function isRetainedListSuffix(
  state: DocumentTopology,
  ids: readonly BlockId[],
): boolean {
  return ids.every((id) => {
    const kind = state.nodes[id]?.type;
    return kind === "paragraph" || kind === "code" || kind === "image";
  });
}
