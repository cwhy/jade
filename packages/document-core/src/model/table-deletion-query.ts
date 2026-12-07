// SPDX-License-Identifier: MPL-2.0
import { isNonEmpty } from "../collections/non-empty.js";
import type { BlockId } from "../types/text.js";
import type { NonEmpty } from "../types/content.js";
import type { CellSelection } from "../types/selection.js";
import type {
  TableDeletionAxis,
  TableDeletionScope,
  TableDeletionPlan,
  TableDeleteCommand,
} from "../types/table-deletion.js";
import type { Table } from "./table-state.js";
import type { CellState } from "./cell-state.js";
import { storedCell } from "./cell-state.js";
import { storedRow, retainedColumn } from "./table-state.js";
import { columnView } from "./table-column-lifecycle.js";
export type DeletionReadState = Pick<CellState, "nodes" | "replicas">;
export interface TableDeletionReadPort<S extends DeletionReadState, W> {
  resolveRange(state: S, selection: CellSelection): CellSelection;
  grid(
    state: S,
    table: BlockId,
  ): {
    readonly table: Table;
    readonly rows: NonEmpty<BlockId>;
    readonly cells: NonEmpty<NonEmpty<BlockId>>;
  };
  captureRange(
    state: S,
    table: BlockId,
    anchor: BlockId,
    focus: BlockId,
  ): CellSelection;
  witness(state: S, cells: readonly BlockId[]): W;
  empty(state: S, cells: readonly BlockId[]): boolean;
}
function nonEmpty<T>(values: readonly T[]): NonEmpty<T> {
  if (!isNonEmpty(values)) throw Error("Selected cell is no longer in this table");
  return values;
}
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
export function deletionPlan<S extends DeletionReadState, W>(
  state: S,
  selection: CellSelection,
  axis: TableDeletionAxis,
  port: TableDeletionReadPort<S, W>,
): TableDeletionPlan<W> {
  if (axis !== "rows" && axis !== "columns" && axis !== "table")
    throw Error("Unknown table deletion scope");
  const selected = port.resolveRange(state, selection),
    g = port.grid(state, selected.table),
    view = columnView(state, g.table);
  const top = g.rows.indexOf(selected.rows[0]),
    firstRow = g.cells[top];
  if (!firstRow) throw Error("Selected cell is no longer in this table");
  const left = firstRow.indexOf(selected.cells[0][0]);
  let scope: TableDeletionScope;
  if (axis === "rows")
    scope = {
      axis,
      targets: selected.rows,
      whole: selected.rows.length === g.rows.length,
    };
  else if (axis === "columns") {
    const targets = nonEmpty(
      view.order
        .filter((id) => retainedColumn(view.columns, id).active)
        .slice(left, left + selected.cells[0].length),
    );
    scope = { axis, targets, whole: targets.length === g.cells[0].length };
  } else scope = { axis, targets: [g.table.id], whole: true };
  const rows = scope.whole || axis === "columns" ? g.rows : selected.rows;
  const cells = rows.map((id) => {
    const row = storedRow(state, id).children;
    return scope.whole || axis === "rows"
      ? [...row]
      : row.slice(left, left + scope.targets.length);
  });
  const first = cells[0]?.[0],
    last = cells.at(-1)?.at(-1);
  if (first === undefined || last === undefined)
    throw Error("Selected cell is no longer in this table");
  const range = port.captureRange(state, g.table.id, first, last);
  return {
    ...scope,
    range,
    geometry: {
      rows: [...g.rows],
      cells: g.cells.map((row) => [...row]),
      widths: g.cells.map((row) =>
        row.map((id) => storedCell(state, id).colwidth ?? null),
      ),
    },
    witness: port.witness(state, cells.flat()),
    empty: port.empty(state, cells.flat()),
    top: scope.whole || axis === "columns" ? 0 : top,
    left: scope.whole || axis === "rows" ? 0 : left,
  };
}
export function validateTableDelete<S extends DeletionReadState, W>(
  state: S,
  intent: TableDeleteCommand<W>,
  port: TableDeletionReadPort<S, W>,
): TableDeletionPlan<W> {
  const plan = deletionPlan(state, intent.selection, intent.axis, port);
  if (!same(plan.geometry, intent.geometry))
    throw Error("Table geometry changed; review deletion again");
  if (!same(plan.witness, intent.witness))
    throw Error("Table contents changed; review deletion again");
  return plan;
}
export function validateDeletedStructures(state: DeletionReadState): void {
  for (const node of Object.values(state.nodes))
    if (node.structureDeletedBy) {
      if (
        typeof node.structureDeletedBy !== "string" ||
        node.live ||
        node.retiredBy !== node.structureDeletedBy
      )
        throw Error("Invalid deleted structure lifecycle");
      if (node.text && !state.replicas[node.text]?.retired)
        throw Error("Deleted text replica is live");
    }
}
