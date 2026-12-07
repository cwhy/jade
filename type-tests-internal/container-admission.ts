// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../packages/document-core/src/types/text.js";
import type { ContainerPlacementState, LayoutAdmissionState, ListInterruption } from "../packages/document-core/src/model/container-placement-state.js";
import {validateContainerHome,validateContainerSlot,validateContainerLayouts} from "../packages/document-core/src/model/container-placement-admission.js";
import {resolveContainerHome,resolveContainerSlot} from "../packages/document-core/src/model/container-placement-query.js";
declare const state: ContainerPlacementState, layout: LayoutAdmissionState, block: BlockId;
let home: unknown, slot: unknown;
// @ts-expect-error Untrusted witnesses are unavailable to placement queries.
resolveContainerHome(state,block,home);
validateContainerHome(state,home);
resolveContainerHome(state,block,home);
// @ts-expect-error An arbitrary retained value is not a validated slot.
resolveContainerSlot(state,block,slot,block,"after");
validateContainerSlot(state,slot);
resolveContainerSlot(state,block,slot,block,"after");
// @ts-expect-error Interruption roots are nonempty.
const empty: ListInterruption = {scope:block,anchor:block,side:"after",roots:[]};
validateContainerLayouts(layout);
const entry = layout.nodes[block]?.listInterruptions?.[0];
if(entry) {
  const first: BlockId = entry.roots[0];
  // @ts-expect-error Admitted baseline structure is a readonly view.
  entry.roots.push(first);
}
void empty;
