// SPDX-License-Identifier: MPL-2.0
// Legacy creation extent is injected into checked placement queries.
import {placementExtent} from "./container-extent.js";
import * as query from "./container-placement-query.js";
export {resolveContainerHome, projectContainerHomes} from "./container-placement-query.js";
export const captureContainerHome=(state,scope)=>query.captureContainerHome(state,scope,placementExtent);
export {validateContainerHome} from "./container-placement-admission.js";
