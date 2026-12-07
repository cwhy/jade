// SPDX-License-Identifier: MPL-2.0
import {creationExtent} from "./creation-extent.js";
import * as query from "./container-placement-query.js";
// Defer the legacy callback to avoid eagerly capturing a cyclic module binding.
export const placementExtent=(state,parent,initial)=>query.placementExtent(state,parent,initial,(current,creation)=>creationExtent(current,creation,Error).roots);
