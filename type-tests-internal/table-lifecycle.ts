// SPDX-License-Identifier: MPL-2.0
import {
  executeTableRow,
  rowIds,
} from "../packages/document-core/src/model/table-row-lifecycle.js";
import {
  executeTableColumn,
  columnIdentity,
  columnIds,
} from "../packages/document-core/src/model/table-column-lifecycle.js";
import type {
  TableState,
  Table,
  TableHost,
  ShapePort,
  RowIntent,
  ColumnIntent,
} from "../packages/document-core/src/model/table-state.js";
import type { BlockId } from "../packages/document-core/src/types/text.js";
declare const state: TableState,
  table: BlockId,
  host: TableHost,
  shapes: ShapePort,
  rowIntent: RowIntent,
  columnIntent: ColumnIntent;
const row = executeTableRow(state, rowIntent, "operation", host, shapes.shape);
const column = executeTableColumn(
  state,
  columnIntent,
  "operation",
  host,
  shapes,
);
const ids = rowIds("operation", 2),
  columnId = columnIdentity(table, "operation");
const cell = columnIds("operation", ids.row);
const registered: Table = {
  id: table,
  type: "table",
  live: true,
  children: [],
  columnOrder: [columnId],
  columns: {
    [columnId]: { id: columnId, active: true, cells: { [ids.row]: cell.cell } },
  },
};
void registered;
// @ts-expect-error A retained column registry must include its order.
const noOrder: Table = {
  id: table,
  type: "table",
  live: true,
  children: [],
  columns: {},
};
// @ts-expect-error A retained column order must include its registry.
const noRegistry: Table = {
  id: table,
  type: "table",
  live: true,
  children: [],
  columnOrder: [columnId],
};
const wrongColumn: Table = {
  id: table,
  type: "table",
  live: true,
  children: [],
  // @ts-expect-error Logical columns are not document block identities.
  columnOrder: [ids.row],
  columns: {},
};
// @ts-expect-error Row inverses cannot be admitted to the column lifecycle.
executeTableColumn(state, row, "undo", host, shapes);
// @ts-expect-error Column inverses cannot be admitted to the row lifecycle.
executeTableRow(state, column, "undo", host, shapes.shape);
// @ts-expect-error Stored source nodes cannot be mutated outside copy-on-write.
state.nodes[table] = { id: table, type: "paragraph", live: true };
host.write("replicas")[cell.text] = {
  // @ts-expect-error The write port keeps replica and node records distinct.
  id: cell.paragraph,
  type: "paragraph",
  live: true,
};
host.write("nodes")[ids.row] = {
  id: ids.row,
  type: "row",
  live: true,
  // @ts-expect-error Replica identities cannot be used as content-tree children.
  children: [cell.text],
};
