// SPDX-License-Identifier: MPL-2.0
import { setCreationVisibility } from "../packages/document-core/src/model/creation-visibility.js";
import type {
  CreationVisibilityRead,
  CreationVisibilityHost,
} from "../packages/document-core/src/model/creation-visibility.js";
import type { BlockId } from "../packages/document-core/src/types/text.js";
declare const state: CreationVisibilityRead,
  host: CreationVisibilityHost,
  block: BlockId;
setCreationVisibility(state, block, true, host);
// @ts-expect-error Visibility projection cannot alter backing text runs.
host.write("runs");
// @ts-expect-error Visibility projection cannot alter creation ownership/activity.
host.write("creations");
// @ts-expect-error The read capability cannot mutate published nodes.
if (state.nodes[block]) state.nodes[block].live = false;
