// SPDX-License-Identifier: MPL-2.0
import {continuationItem} from "./list-continuation.js";
import { retainedScopedBody } from "./text-conversion.js";
import { isRetainedListSuffix } from "./list-suffix.js";
import { creationProseContainer } from "./creation-extent.js";
import { validateFlowFamily } from "./flow-placement.js";
import { isImmutable } from "./immutable.js";
import {reviewListCutLedger} from "./list-cut-review.js";
const checked = new WeakMap();
export function validateListFamilies(state) {
  const families = state.listFamilies;
  if (!families || typeof families !== "object" || Array.isArray(families))
    throw Error("Missing list-boundary registry");
  const prior = checked.get(families);
  if (
    isImmutable(families) &&
    prior?.nodes === state.nodes &&
    prior?.boundaries === state.boundaries
  )
    return;
  const blocks = new Set(),
    wrappers = new Set(),
    markers = new Set();
  for (const [id, f] of Object.entries(families)) {
    if (
      f?.kind === "flow" ||
      f?.homePins !== undefined ||
      f?.flowRegions !== undefined
    )
      validateFlowFamily(state, f);
    if (
      !f ||
      (f.textType !== undefined && (f.kind !== "prose" || f.textType !== "code" || state.nodes[f.source]?.type !== "code" || f.layout?.blocks.some(id => state.nodes[id]?.type !== "code"))) ||
      f.id !== id ||
      typeof f.source !== "string" ||
      (["prose", "flow"].includes(f.kind)
        ? typeof f.parent !== "string" ||
          !(
            ["doc", "cell"].includes(state.nodes[f.parent]?.type) ||
            creationProseContainer(state, f.source, state.nodes[f.parent]) ||
            continuationItem(state,f.source,state.nodes[f.parent]) ||
            (state.nodes[f.parent]?.type === "list_item" && retainedScopedBody(state,f.source))
          )
        : typeof f.homeItem !== "string" ||
          typeof f.list !== "string" ||
          !Array.isArray(f.rest))
    )
      throw Error("Invalid logical list family");
    if (
      !["prose", "flow"].includes(f.kind) &&
      f.childList &&
      !f.rest?.includes(f.childList) &&
      !f.generatedChildList
    )
      throw Error("Missing generated child list ownership");
    if (f.generatedChildList !== undefined) {
      const child = state.nodes[f.childList];
      // Explicit deletion retains child identities for Undo. A retired list
      // may therefore retain a nonempty child array, but all those children
      // must belong to the same validated retirement.
      const retirement=child?.structureDeletedBy||child?.clearedBy;
      const retained=!!retirement && !child.live && child.retiredBy===retirement && child.children?.every(id=>{const n=state.nodes[id];return n&&!n.live&&n.retiredBy===retirement&&(n.structureDeletedBy||n.clearedBy)===retirement;});
      if (
        f.generatedChildList !== true ||
        f.kind ||
        !["ordered_list", "bullet_list"].includes(child?.type) ||
        !Array.isArray(child.children) ||
        child.live !== (!!child.children.length && !retained) ||
        !f.rest?.length ||
        f.rest.includes(f.childList) ||
        !isRetainedListSuffix(state, f.rest)
      )
        throw Error("Invalid generated attachment child list");
    }
    reviewListCutLedger(state,f,{blocks,wrappers,markers});
  }
  if (
    isImmutable(families) &&
    isImmutable(state.nodes) &&
    isImmutable(state.boundaries)
  )
    checked.set(families, { nodes: state.nodes, boundaries: state.boundaries });
}
