// SPDX-License-Identifier: MPL-2.0
import { treeParent } from "../model/tree.js";
import { selectionStructure } from "./structure.js";
import { ReviewRequired } from "./range.js";

const allowed = new Set([
  "paragraph",
  "code",
  "image",
  "ordered_list",
  "bullet_list",
  "list_item",
]);
const fail = (message) => {
  throw new ReviewRequired(message);
};

// Whole blocks have structural endpoints. In particular, an image-ending item
// must not borrow a caret from the next item merely to become copyable.
export function captureBlockRange(state, anchor, focus = anchor) {
  const structure = selectionStructure(state);
  const aView = structure.node(anchor),
    fView = structure.node(focus);
  // Effective text blocks may own sources under several stored list items.
  // Capture the displayed siblings and their exact source identities together.
  if (
    aView?.text &&
    fView?.text &&
    (structure.group(anchor).blocks.length > 1 ||
      structure.group(focus).blocks.length > 1 ||
      structure.parent(anchor)?.id !== treeParent(state, anchor)?.id ||
      structure.parent(focus)?.id !== treeParent(state, focus)?.id)
  ) {
    const parent = structure.parent(anchor);
    if (!parent || structure.parent(focus)?.id !== parent.id)
      fail("Select whole blocks within one container");
    const ai = parent.children.indexOf(anchor),
      fi = parent.children.indexOf(focus);
    const blocks = parent.children.slice(
      Math.min(ai, fi),
      Math.max(ai, fi) + 1,
    );
    if (blocks.some((id) => !structure.node(id)?.text))
      fail("Select text blocks within one displayed container");
    return {
      kind: "blocks",
      version: 2,
      epoch: state.epoch,
      parent: parent.id,
      anchor,
      focus,
      backwards: ai > fi,
      blocks,
      sources: blocks.flatMap((id) => structure.group(id).blocks),
    };
  }
  anchor = structure.node(anchor)?.sourceContainer || anchor;
  focus = structure.node(focus)?.sourceContainer || focus;
  const a = state.nodes[anchor],
    f = state.nodes[focus];
  const parent = a && treeParent(state, anchor);
  if (
    !a?.live ||
    !f?.live ||
    !parent ||
    treeParent(state, focus)?.id !== parent.id
  )
    fail("Select whole blocks within one container");
  const ai = parent.children.indexOf(anchor),
    fi = parent.children.indexOf(focus);
  if (ai < 0 || fi < 0) fail("Selected blocks are unavailable");
  const blocks = parent.children.slice(Math.min(ai, fi), Math.max(ai, fi) + 1);
  if (blocks.some((id) => !allowed.has(state.nodes[id]?.type)))
    fail("Use whole-cell selection for table content");
  return {
    kind: "blocks",
    version: 1,
    epoch: state.epoch,
    parent: parent.id,
    anchor,
    focus,
    backwards: ai > fi,
    blocks,
  };
}

export function resolveBlockRange(state, range) {
  if (
    range?.kind !== "blocks" ||
    ![1, 2].includes(range.version) ||
    range.epoch !== state.epoch
  )
    fail("Document changed; select the blocks again");
  const now = captureBlockRange(state, range.anchor, range.focus);
  if (
    now.version !== range.version ||
    JSON.stringify(now.sources) !== JSON.stringify(range.sources) ||
    now.parent !== range.parent ||
    JSON.stringify(now.blocks) !== JSON.stringify(range.blocks)
  )
    fail("Selected block structure changed; select it again");
  // As with whole-cell copy, read the current contents of the selected live
  // identities. Text edits do not invalidate an otherwise intact selection.
  return now;
}
