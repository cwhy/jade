// SPDX-License-Identifier: MPL-2.0
import type { CreationActive } from "../packages/document-core/src/types/creation.js";
import type { CreationDeactivation } from "../packages/document-core/src/model/adjacent-creation-state.js";
import type {
  CreationActivityHost,
  CreationActivityRecord,
} from "../packages/document-core/src/model/creation-activity.js";
declare const host: CreationActivityHost<CreationActivityRecord>;
declare const record: CreationActivityRecord;
// @ts-expect-error Activity orchestration cannot rewrite the node or replica tables.
host.write("nodes");
// @ts-expect-error Retained creator activity is immutable through the read port.
record.active = false;
// @ts-expect-error Placements' independent holds cannot be changed through this command.
record.holds["move"] = false;
const inverse: CreationDeactivation = {
  kind: "creationActive",
  creation: "birth",
  active: false,
};
const shared: CreationActive<false> = inverse;
const wrong: CreationDeactivation = {
  kind: "creationActive",
  creation: "birth",
  // @ts-expect-error A new creation returns a deactivation inverse, never an activation.
  active: true,
};
void [shared, wrong];
