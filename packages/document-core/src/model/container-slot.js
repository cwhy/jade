// SPDX-License-Identifier: MPL-2.0
import {placementExtent} from "./container-extent.js";
import * as query from "./container-placement-query.js";
export {rootItem, resolveContainerSlot} from "./container-placement-query.js";
export const captureContainerSlot=(state,scope,source)=>query.captureContainerSlot(state,scope,source,placementExtent);
export {validateContainerSlot} from "./container-placement-admission.js";
