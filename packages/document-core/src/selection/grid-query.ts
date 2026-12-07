// SPDX-License-Identifier: MPL-2.0
// Pure grid identity queries shared by view selection and authority admission.
// No text engine/planner import: the server must not depend on range planning.
import type {
  DocumentTopology,
  DocumentTopologyNode,
  DocumentReadView,
} from "../types/document.js";
import type { BlockId } from "../types/text.js";
import type { CellSelection, BoundarySelection } from "../types/selection.js";
import type { NonEmpty } from "../types/content.js";
type State = DocumentTopology & { readonly epoch: number };
type Structure = Pick<DocumentReadView, "parent">;
interface TableGrid {
  readonly table: Extract<DocumentTopologyNode, { type: "table" }>;
  readonly rows: NonEmpty<BlockId>;
  readonly cells: NonEmpty<NonEmpty<BlockId>>;
}

function fail(message: string): never {
  throw new Error(message);
}
// Each call follows a non-empty grid or endpoint-membership check.
const nonEmpty = <T>(values: readonly T[]): NonEmpty<T> =>
  values as NonEmpty<T>;
export function tableGrid(
  state: State,
  structure: Structure,
  tableId: BlockId,
): TableGrid {
  const table = state.nodes[tableId];
  if (!table?.live || table.type !== "table" || !structure.parent(tableId))
    fail("Table selection target is unavailable");
  const rows = table.children,
    cells = rows.map((id) => {
      const row = state.nodes[id];
      if (!row?.live || row.type !== "row" || !row.children.length)
        fail("Invalid table grid");
      return nonEmpty(
        row.children.map((id) => {
          const c = state.nodes[id];
          if (
            !c?.live ||
            c.type !== "cell" ||
            (c.colspan ?? 1) !== 1 ||
            (c.rowspan ?? 1) !== 1
          )
            fail("Selection requires a regular grid");
          return id;
        }),
      );
    });
  if (!rows.length || cells.some((row) => row.length !== cells[0]!.length))
    fail("Selection requires a regular grid");
  return { table, rows: nonEmpty(rows), cells: nonEmpty(cells) };
}
function locate(grid: TableGrid, id: BlockId) {
  for (let row = 0; row < grid.cells.length; row++) {
    const col = grid.cells[row]!.indexOf(id);
    if (col >= 0) return { row, col };
  }
  fail("Selected cell is no longer in this table");
}
// Local view state only. Identity snapshots prevent a changed rectangle from
// silently expanding its targets after a peer inserts or moves a row/column.
export function captureCellRange(
  state: State,
  structure: Structure,
  table: BlockId,
  anchor: BlockId,
  focus = anchor,
): CellSelection {
  const grid = tableGrid(state, structure, table),
    a = locate(grid, anchor),
    f = locate(grid, focus);
  const top = Math.min(a.row, f.row),
    bottom = Math.max(a.row, f.row),
    left = Math.min(a.col, f.col),
    right = Math.max(a.col, f.col);
  return {
    kind: "cells",
    version: 1,
    epoch: state.epoch,
    table,
    anchor,
    focus,
    rows: nonEmpty(grid.rows.slice(top, bottom + 1)),
    cells: nonEmpty(
      grid.cells
        .slice(top, bottom + 1)
        .map((row) => nonEmpty(row.slice(left, right + 1))),
    ),
  };
}
export function resolveCellRange(
  state: State,
  structure: Structure,
  range: CellSelection,
): CellSelection {
  if (
    range?.kind !== "cells" ||
    range.version !== 1 ||
    range.epoch !== state.epoch
  )
    fail("Document changed; select cells again");
  const now = captureCellRange(
    state,
    structure,
    range.table,
    range.anchor,
    range.focus,
  );
  if (
    JSON.stringify(now.rows) !== JSON.stringify(range.rows) ||
    JSON.stringify(now.cells) !== JSON.stringify(range.cells)
  )
    fail("Table structure changed; select cells again");
  return now;
}

export function captureTableBoundary(
  state: State,
  structure: Structure,
  tableId: BlockId,
): BoundarySelection {
  const { table } = tableGrid(state, structure, tableId);
  // tableGrid has established a live reachable parent in this read view.
  const parent = structure.parent(table.id)!;
  return {
    kind: "boundary",
    version: 1,
    epoch: state.epoch,
    parent: parent.id,
    before: table.id,
  };
}
export function resolveTableBoundary(
  state: State,
  structure: Structure,
  range: BoundarySelection,
): BoundarySelection {
  if (
    range?.kind !== "boundary" ||
    range.version !== 1 ||
    range.epoch !== state.epoch
  )
    fail("Document changed; select the table boundary again");
  const now = captureTableBoundary(state, structure, range.before);
  if (now.parent !== range.parent)
    fail("Table boundary moved; select it again");
  return now;
}
