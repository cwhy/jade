// SPDX-License-Identifier: MPL-2.0
import {boundaryHoldHost} from "./boundary-hold-host.js";
import * as holds from "./boundary-holds.js";
export {captureSourceEdge, validateSourceEdge, resolveSourceEdge, sameSourceBoundary} from "./source-edge-query.js";
export {holdSourceEdge, validateSourceEdgeHold} from "./boundary-holds.js";
export const syncSourceEdgeHold=(state,record,active,host)=>holds.syncSourceEdgeHold(record,active,boundaryHoldHost(state,host));
