// SPDX-License-Identifier: MPL-2.0
import type {
  BlockId,
  ColumnId,
  InsertColumnCommand,
  InsertRowCommand,
  RowSide,
  CellNavigationPlan,
  TextSelection,
  CellSelection,
} from "@cwhy/jade-core/types";
declare const block: BlockId,
  column: ColumnId,
  text: TextSelection,
  cells: CellSelection;
const insert: InsertColumnCommand = {
  kind: "tableInsertColumn",
  table: block,
  template: column,
  before: null,
};
// @ts-expect-error Logical columns are distinct from row/cell tree nodes.
const wrongTemplate: InsertColumnCommand = { ...insert, template: block };
const wrongRow: InsertRowCommand = {
  kind: "tableInsertRow",
  table: block,
  // @ts-expect-error Columns cannot be supplied as row templates.
  template: column,
  before: null,
  columns: [block],
};
// @ts-expect-error Insertion side belongs to its axis.
const wrongSide: RowSide = "left";
const wrongSelection: CellNavigationPlan<object> = {
  intent: null,
  state: {},
  // @ts-expect-error Ordinary cell navigation cannot return a cell rectangle.
  selection: cells,
};
const selected: CellNavigationPlan<object> = {
  intent: null,
  state: {},
  selection: text,
};
void [wrongTemplate, wrongRow, wrongSide, wrongSelection, selected];
