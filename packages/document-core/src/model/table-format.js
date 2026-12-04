// SPDX-License-Identifier: MPL-2.0
import { structuralLanguageShape } from "./code-language.js";
import { tableGrid } from "../selection/grid.js";
import * as model from "./table-format-model.js";
export { CELL_STYLE_PROPERTIES, checkTableStyle } from "./table-style.js";
export { validateTableFormats } from "./table-format-model.js";
export const validateTableFormat = (state, intent) =>
  model.validateTableFormat(state, intent, tableGrid);
export const executeTableFormat = (state, intent, action, host) =>
  model.executeTableFormat(state, intent, action, host, tableGrid);

// Inactive style history has no live contribution. Keep it in storage for Redo,
// but do not treat it as a dependency preventing structural Undo. Visible
// properties still participate in the caller's exact shape comparison.
export function structuralStyleShape(node) {
  node = structuralLanguageShape(node);
  if (
    !node.tableFormats ||
    node.tableFormats.layers.some((layer) => layer.active)
  )
    return node;
  const { tableFormats, ...shape } = node;
  return shape;
}
