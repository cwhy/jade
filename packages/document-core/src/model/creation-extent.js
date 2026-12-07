// SPDX-License-Identifier: MPL-2.0
import {restoreCreatedWrapper} from "./creation-queries.js";
export {creationExtent,creationProseContainer,creationProseParent} from "./creation-queries.js";
// The complete inverse union remains legacy. Only wrap restoration changes here.
export function extentRestoration(state,inverse,creations,fail) {
  if(inverse.kind==='batch')return {...inverse,intents:inverse.intents.map(i=>extentRestoration(state,i,creations,fail))};
  return inverse.kind==='treeRestore'&&inverse.mode==='wrap'
    ?restoreCreatedWrapper(state,inverse,creations,fail):inverse;
}
