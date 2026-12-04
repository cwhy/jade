// SPDX-License-Identifier: MPL-2.0
import type { BlockSelection, StableGap } from "./selection.js";
// Witness payloads remain the authority's responsibility. Planning transports
// the same witness type without claiming to validate retained storage history.
export interface BlockDeletePreview<W> {
  readonly version: 1;
  readonly kind: "blocks";
  readonly range: BlockSelection;
  readonly witness: W;
}
export interface BlockDeleteCommand<W> {
  readonly kind: "deleteBlocks";
  readonly range: BlockSelection;
  readonly witness: W;
}
export type BlockDeletePlan<S, W> = {
  readonly intent: BlockDeleteCommand<W>;
  readonly state: S;
} & (
  | { readonly after: StableGap; readonly selection?: never }
  | { readonly selection: BlockSelection; readonly after?: never }
);
