// SPDX-License-Identifier: MPL-2.0
// Convert only complete item scopes. DOM/controller code must not silently
// widen a nested or mixed-container selection into an unselected parent item.
import { treeParent } from "../model/tree.js";
import { documentView } from "../document/read.js";
import {
  captureRange,
  validateDestination,
  ReviewRequired,
} from "../selection/range.js";
import { resolveBlockRange } from "../selection/blocks.js";
const lists = new Set(["ordered_list", "bullet_list"]);
const fail = () => {
  throw new ReviewRequired(
    "Select complete items within one list to convert to code",
  );
};
export function listConversionSelection(state, selection) {
  const view = documentView(state);
  let scope,
    items,
    selectedText = null,
    textSelection = null;
  if (selection.kind === "blocks") {
    const range = resolveBlockRange(state, selection),
      nodes = range.blocks.map((id) => state.nodes[id]);
    if (nodes.length === 1 && lists.has(nodes[0]?.type)) {
      scope = nodes[0].id;
      items = [...nodes[0].children];
    } else if (
      nodes.every((n) => n?.type === "list_item") &&
      lists.has(state.nodes[range.parent]?.type)
    ) {
      scope = range.parent;
      items = nodes.map((n) => n.id);
    } else return null;
  } else {
    if (selection.kind) return null;
    const range = validateDestination(state, selection);
    textSelection = range;
    const slices = range.slices.filter(
      (s, i) => i === 0 || i < range.slices.length - 1 || s.to > 0,
    );
    const owners = slices.map((s) => {
      for (let n = view.node(s.block); n; n = view.parent(n.id)) {
        const parent = view.parent(n.id);
        if (
          n.type === "list_item" &&
          lists.has(parent?.type) &&
          ["doc", "cell"].includes(view.parent(parent.id)?.type)
        )
          return {
            scope: parent.sourceList || parent.id,
            item: n.sourceContainer || n.id,
          };
      }
      return null;
    });
    if (owners.every((o) => !o)) return null;
    if (owners.some((o) => !o || o.scope !== owners[0].scope)) fail();
    scope = owners[0].scope;
    items = [...new Set(owners.map((o) => o.item))];
    selectedText = new Set(slices.map((s) => s.block));
  }
  const parent = treeParent(state, scope);
  if (!parent || !["doc", "cell"].includes(parent.type)) fail();
  const text = [];
  function visit(id) {
    const node = state.nodes[id];
    if (!node?.live) fail();
    if (node.text) {
      // A displayed continuation is not permission to convert its hidden or
      // separately displayed sibling content. Explicit whole-item selection is.
      const visible = view.sourceId(id);
      if (!visible || (selectedText && !selectedText.has(visible))) fail();
      if (!text.includes(visible)) text.push(visible);
    }
    for (const child of node.children || []) visit(child);
  }
  items.forEach(visit);
  if (!text.length) fail();
  return {
    parent: parent.id,
    scope,
    items,
    itemCount: items.length,
    selection:
      textSelection ||
      captureRange(
        state,
        { block: text[0], offset: 0 },
        { block: text.at(-1), offset: view.length(text.at(-1)) },
      ),
  };
}
