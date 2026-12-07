// SPDX-License-Identifier: MPL-2.0
import { captureRange, ReviewRequired } from "./text-query.js";
import * as grid from "./grid-query.js";
import type { DocumentTopology, DocumentReadView } from "../types/document.js";
import type { BlockId } from "../types/text.js";
import type {
  CellSelection,
  BoundarySelection,
  TextSelection,
} from "../types/selection.js";
export type TableSelectionState = DocumentTopology & { readonly epoch: number };
export function selectionQuery<A extends readonly unknown[], R>(
  fn: (...args: A) => R,
): (...args: A) => R {
  return (...args) => {
    try {
      return fn(...args);
    } catch (error) {
      throw new ReviewRequired(
        error instanceof Error ? error.message : String(error),
      );
    }
  };
}
const tableGrid = selectionQuery(grid.tableGrid);
export const captureCellRange = selectionQuery(grid.captureCellRange);
export const resolveCellRange = selectionQuery(grid.resolveCellRange);
export const captureTableBoundary = selectionQuery(grid.captureTableBoundary);
export const resolveTableBoundary = selectionQuery(grid.resolveTableBoundary);
// Selection exit and Tab navigation must agree on the first editable descendant.
export function firstTextDescendant(
  state: DocumentTopology,
  id: BlockId,
): BlockId | undefined {
  const node = state.nodes[id];
  if (!node?.live) return;
  if (node.text) return id;
  for (const child of node.children || []) {
    const found = firstTextDescendant(state, child);
    if (found) return found;
  }
}
export function firstCellText(
  state: TableSelectionState,
  read: () => DocumentReadView,
  cell: BlockId,
): TextSelection {
  const block = firstTextDescendant(state, cell);
  if (!block)
    throw new ReviewRequired(
      "Destination has no editable text; creating a paragraph is not qualified yet",
    );
  return captureRange(
    read(),
    state.epoch,
    { block, offset: 0 },
    { block, offset: 0 },
  );
}
export function leaveTableSelection(
  state: TableSelectionState,
  read: () => DocumentReadView,
  range: CellSelection | BoundarySelection,
): TextSelection {
  const view = selectionQuery(read);
  if (range.kind === "cells") {
    const current = resolveCellRange(state, view(), range);
    return firstCellText(state, read, current.focus);
  }
  const current = resolveTableBoundary(state, view(), range),
    grid = tableGrid(state, view(), current.before);
  return firstCellText(state, read, grid.cells[0][0]);
}
