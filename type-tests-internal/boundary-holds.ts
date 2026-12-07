// SPDX-License-Identifier: MPL-2.0
import type {BoundaryHoldActive} from "../packages/document-core/src/model/boundary-retention-state.js";
import type {RetainedBoundaryHold, CreationHoldPatch, BoundaryHoldHost, DisplayBoundaryHolds} from "../packages/document-core/src/model/boundary-hold-state.js";
declare const activeInverse: BoundaryHoldActive<true>, host: BoundaryHoldHost, hold: RetainedBoundaryHold;
// @ts-expect-error Active retained holds must carry a deactivation inverse.
const wrong: RetainedBoundaryHold={active:true,inverse:activeInverse};
// @ts-expect-error One patch owns one hold field; it cannot replace both lifecycles.
const both: CreationHoldPatch={boundaryHold:hold,displayHolds:{previous:hold}};
// @ts-expect-error The boundary-hold port cannot execute a structural mutation.
host.execute({kind:"treeDelete",node:"x"},"action");
const inverse=host.execute({kind:"listHold",family:"f",boundary:"b"},"action");
const deactivate: false=inverse.active;
const reactivate: true=host.execute(inverse,"undo").active;
declare const display: DisplayBoundaryHolds;
// @ts-expect-error Read-only display ownership cannot be changed without the port.
display.previous=hold;
void [wrong,both,deactivate,reactivate];
