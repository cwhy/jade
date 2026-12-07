// SPDX-License-Identifier: MPL-2.0
import type { NonEmpty } from "../types/content.js";
import type { BlockId, ColumnId } from "../types/text.js";
import type {
  RowSizeWitness,
  ColumnSizeWitness,
  ColumnSizeValue,
  ResizeRowCommand,
  ResizeColumnCommand,
} from "../types/table-appearance.js";
import type { TableState, TableMaps } from "./table-state.js";
import { storedRow, storedTable } from "./table-state.js";
import { columnView } from "./table-column-lifecycle.js";
export type SizeState = Pick<TableState, "nodes">;
export type GridLookup<S> = (
  state: S,
  table: BlockId,
) => {
  readonly rows: NonEmpty<BlockId>;
  readonly cells: NonEmpty<NonEmpty<BlockId>>;
};
export interface SizeHost {
  write(key: "nodes"): TableMaps["nodes"];
  fail(message: string): Error;
}
export interface RestoreRowHeight extends Omit<ResizeRowCommand, "kind"> {
  readonly kind: "restoreRowHeight";
  readonly owner: string | null;
}
export interface RestoreColumnWidth
  extends Omit<ResizeColumnCommand, "kind" | "width"> {
  readonly kind: "restoreColumnWidth";
  readonly values: readonly ColumnSizeValue[];
}
function mapNonEmpty<T, R>(
  values: NonEmpty<T>,
  map: (value: T) => R,
): NonEmpty<R> {
  const [first, ...rest] = values;
  return [map(first), ...rest.map(map)];
}
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
export const MIN_ROW_HEIGHT = 24;
export const MAX_ROW_HEIGHT = 10000; // Defensive lab bound; content may grow beyond it.
const valid = (value: unknown): value is number =>
  typeof value === "number" &&
  Number.isSafeInteger(value) &&
  value >= MIN_ROW_HEIGHT &&
  value <= MAX_ROW_HEIGHT;
export function rowResizeWitness<S extends SizeState>(
  state: S,
  tableId: BlockId,
  rowId: BlockId,
  gridLookup: GridLookup<S>,
): RowSizeWitness {
  const grid = gridLookup(state, tableId),
    row = state.nodes[rowId];
  if (!grid.rows.includes(rowId) || !row?.live || row.type !== "row")
    throw Error("Resize row is unavailable");
  return {
    table: tableId,
    row: rowId,
    height: row.minHeight ?? null,
    owner: row.heightOwner ?? null,
  };
}
export function validateRowResize<S extends SizeState>(
  state: S,
  intent: ResizeRowCommand,
  gridLookup: GridLookup<S>,
) {
  if (intent.height !== null && !valid(intent.height))
    throw Error(
      "Row minimum height must be an integer between 24 and 10000 pixels, or null for automatic",
    );
  const current = rowResizeWitness(state, intent.table, intent.row, gridLookup);
  if (!same(current, intent.expected))
    throw Error("Row height changed; start resizing again");
  return current;
}
export function validateRowHeightOwners(state: SizeState) {
  for (const n of Object.values(state.nodes))
    if (
      ("minHeight" in n && n.minHeight !== undefined) ||
      ("heightOwner" in n && n.heightOwner !== undefined)
    ) {
      if (
        n.type !== "row" ||
        (n.minHeight !== undefined && !valid(n.minHeight)) ||
        (n.heightOwner !== undefined &&
          (typeof n.heightOwner !== "string" || !n.heightOwner))
      )
        throw Error("Invalid row height ownership");
    }
}
export function executeRowResize<S extends SizeState>(
  state: S,
  intent: ResizeRowCommand | RestoreRowHeight,
  action: string,
  { write, fail }: SizeHost,
  gridLookup: GridLookup<S>,
): RestoreRowHeight {
  const current = rowResizeWitness(state, intent.table, intent.row, gridLookup);
  if (!same(current, intent.expected))
    throw fail("Row height changed; Undo/Redo cannot overwrite it");
  const height = intent.height,
    owner = intent.kind === "tableResizeRow" ? action : intent.owner;
  if (
    (height !== null && !valid(height)) ||
    (owner !== null && (typeof owner !== "string" || !owner))
  )
    throw fail("Invalid row height restoration");
  const row = { ...storedRow(state, current.row) };
  if (height === null) delete row.minHeight;
  else row.minHeight = height;
  if (owner === null) delete row.heightOwner;
  else row.heightOwner = owner;
  write("nodes")[row.id] = row;
  return {
    kind: "restoreRowHeight",
    table: current.table,
    row: current.row,
    expected: rowResizeWitness(state, current.table, current.row, gridLookup),
    height: current.height,
    owner: current.owner,
  };
}

export const MIN_COLUMN_WIDTH = 120;
export const MAX_COLUMN_WIDTH = 10000; // Defensive lab admission bound, not a product capacity promise.
export function columnResizeWitness<S extends SizeState>(
  state: S,
  tableId: BlockId,
  column: ColumnId,
  gridLookup: GridLookup<S>,
): ColumnSizeWitness {
  const grid = gridLookup(state, tableId),
    view = columnView(state, storedTable(state, tableId)),
    entry = view.columns[column];
  if (!entry?.active) throw Error("Resize column is unavailable");
  const cells = mapNonEmpty(grid.rows, (row) => {
    const id = entry.cells[row];
    if (!id) throw Error("Invalid existing column width");
    return id;
  });
  const widths = mapNonEmpty(cells, (id): ColumnSizeValue => {
    const n = state.nodes[id],
      width = n?.type === "cell" ? (n.colwidth ?? null) : null;
    if (
      !n?.live ||
      n.type !== "cell" ||
      (width !== null &&
        (!Array.isArray(width) ||
          width.length !== 1 ||
          !Number.isFinite(width[0]) ||
          width[0] <= 0))
    )
      throw Error("Invalid existing column width");
    return { id, width: width && [width[0]!], owner: n.widthOwner ?? null };
  });
  return { table: tableId, column, rows: [...grid.rows], cells, widths };
}
export function validateColumnResize<S extends SizeState>(
  state: S,
  intent: ResizeColumnCommand,
  gridLookup: GridLookup<S>,
) {
  if (
    !Number.isSafeInteger(intent.width) ||
    intent.width < MIN_COLUMN_WIDTH ||
    intent.width > MAX_COLUMN_WIDTH
  )
    throw Error("Column width must be an integer between 120 and 10000 pixels");
  const current = columnResizeWitness(
    state,
    intent.table,
    intent.column,
    gridLookup,
  );
  if (!same(current, intent.expected))
    throw Error("Column width or row structure changed; start resizing again");
  return current;
}
export function validateColumnWidthOwners(state: SizeState) {
  for (const n of Object.values(state.nodes))
    if ("widthOwner" in n && n.widthOwner !== undefined) {
      if (
        n.type !== "cell" ||
        typeof n.widthOwner !== "string" ||
        !n.widthOwner ||
        !Array.isArray(n.colwidth) ||
        n.colwidth.length !== 1 ||
        !Number.isFinite(n.colwidth[0]) ||
        n.colwidth[0] <= 0
      )
        throw Error("Invalid column width ownership");
    }
}
export function executeColumnResize<S extends SizeState>(
  state: S,
  intent: ResizeColumnCommand | RestoreColumnWidth,
  action: string,
  { write, fail }: SizeHost,
  gridLookup: GridLookup<S>,
): RestoreColumnWidth {
  const current = columnResizeWitness(
    state,
    intent.table,
    intent.column,
    gridLookup,
  );
  if (!same(current, intent.expected))
    throw fail(
      "Column width or row structure changed; Undo/Redo cannot overwrite it",
    );
  const before = current.widths;
  const values: readonly ColumnSizeValue[] =
    intent.kind === "tableResizeColumn"
      ? before.map((x) => ({ id: x.id, width: [intent.width], owner: action }))
      : intent.values;
  if (
    !Array.isArray(values) ||
    !same(
      values.map((x) => x.id),
      current.cells,
    )
  )
    throw fail("Resize restoration identities changed");
  for (const value of values) {
    const cell = state.nodes[value.id];
    if (!cell || cell.type !== "cell")
      throw fail("Resize restoration identities changed");
    const n = { ...cell };
    if (value.width === null) delete n.colwidth;
    else n.colwidth = [...value.width];
    if (value.owner === null) delete n.widthOwner;
    else n.widthOwner = value.owner;
    write("nodes")[n.id] = n;
  }
  return {
    kind: "restoreColumnWidth",
    table: current.table,
    column: current.column,
    expected: columnResizeWitness(
      state,
      current.table,
      current.column,
      gridLookup,
    ),
    values: before,
  };
}
