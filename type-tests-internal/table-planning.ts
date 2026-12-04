// SPDX-License-Identifier: MPL-2.0
import {
  planInsertRow,
  planInsertColumn,
  planNavigateCell,
  planClearCells,
} from "../packages/document-core/src/commands/table-plan.js";
import type {
  RowPlanPort,
  ColumnPlanPort,
  ClearCellsPort,
} from "../packages/document-core/src/commands/table-plan.js";
import type { TableState } from "../packages/document-core/src/commands/table-query.js";
import type {
  BlockSelection,
  CellSelection,
  TextSelection,
} from "../packages/document-core/src/types/index.js";
declare const state: TableState,
  row: RowPlanPort<TableState>,
  column: ColumnPlanPort<TableState>,
  clear: ClearCellsPort<TableState, { readonly nodes: readonly object[] }>,
  text: TextSelection,
  cells: CellSelection,
  blocks: BlockSelection;
planInsertRow(state, cells, row, { side: "above" });
planInsertColumn(state, text, column, { side: "right" });
planNavigateCell(state, text, row, { direction: -1 });
const result = planClearCells(state, cells, clear);
// @ts-expect-error Clearing cells does not accept a text selection.
planClearCells(state, text, clear);
// @ts-expect-error Inserting a row requires a text or cell selection, not arbitrary blocks.
planInsertRow(state, blocks, row);
// @ts-expect-error Navigation directions are exactly one cell in either direction.
planNavigateCell(state, text, row, { direction: 2 });
// @ts-expect-error The authority's witness remains typed through the clear plan.
if (result.intent) result.intent.witness.nodes.push({});
