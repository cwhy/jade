// SPDX-License-Identifier: MPL-2.0
import type {
  CreationPlacementRecord,
  PlacementOverride,
  CreationProjectionHost,
  PlacementInverse,
} from "../packages/document-core/src/model/creation-placement-state.js";
import type { CreatedItemMove } from "../packages/document-core/src/model/item-placement.js";
declare const record: CreationPlacementRecord,
  intent: CreatedItemMove,
  host: CreationProjectionHost;
const many: CreationPlacementRecord = {
  ...record,
  // @ts-expect-error Each accepted placement owns exactly one creation.
  creations: ["first", "second"],
};
// @ts-expect-error Overrides must identify an explicit subject or a creation.
const anonymous: PlacementOverride = { basis: null };
// @ts-expect-error Structural cached inverses do not contain media operations.
const media: PlacementInverse = { kind: "mediaNoop" };
// @ts-expect-error Projection execution cannot invoke text mutation commands.
host.execute({ kind: "insert", text: "bad" }, "action");
// @ts-expect-error Retained registry records are readonly observations.
record.predecessor = "changed";
const nested: PlacementInverse = {
  kind: "batch",
  intents: [{ kind: "batch", intents: [] }],
};
void [many, anonymous, media, intent, nested];

import type {
  CreationPlacementHost,
  PreparedPlacement,
  CreationPlacementActive,
} from "../packages/document-core/src/model/creation-placement-state.js";
declare const lifecycle: CreationPlacementHost;
// @ts-expect-error Lifecycle mutation cannot replace unrelated creation metadata.
lifecycle.write("creations");
// @ts-expect-error Every prepared placement holds exactly one creation.
const empty: PreparedPlacement = { creations: [], boundaryInverse: null };
const wrongTarget: CreationPlacementActive = {
  kind: "creationPlacementActive",
  // @ts-expect-error Placement activity cannot target a list boundary.
  family: "f",
  boundary: "b",
  active: true,
};
void [empty, wrongTarget];
