// SPDX-License-Identifier: MPL-2.0
import {placementBoundaryPath as boundaryPath} from "./creation-placement-model.js";
export {orderedCreationPlacements,placementSubject,requiredCreationPlacements,suspendCreationPlacements,resumeCreationPlacements} from "./creation-placement-model.js";
// The full command union is still legacy. Only boundary commands enter this path.
export function placementBoundaryPath(state,intent,resolve) {
  return ["listEnter","listBoundaryActive","listHold","listHoldActive"].includes(intent.kind)
    ?boundaryPath(state,intent,resolve):null;
}
