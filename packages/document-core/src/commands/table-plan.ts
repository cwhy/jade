// SPDX-License-Identifier: MPL-2.0
import { captureRange, ReviewRequired } from "../selection/text-query.js";
import {
  captureTableBoundary,
  resolveCellRange,
} from "../selection/grid-query.js";
import { tableContext, insertionContext } from "./table-query.js";
import type { TableState, TableTarget } from "./table-query.js";
import type { DocumentReadView } from "../types/document.js";
import type { BlockId, ColumnId } from "../types/text.js";
import type {
  CellSelection,
  TextSelection,
  StableGap,
} from "../types/selection.js";
import type {
  TableEditSelection,
  RowSide,
  ColumnSide,
  CellDirection,
  InsertRowCommand,
  InsertColumnCommand,
  ClearCellsCommand,
  CaretCommandPlan,
  SelectionCommandPlan,
  CellNavigationPlan,
} from "../types/table-commands.js";
interface ReadPort<S extends TableState> {
  view(state: S): DocumentReadView;
}
interface ApplyPort<S, I> {
  apply(state: S, intent: I): S;
}
interface GapPort<S> {
  gapAt(state: S, block: BlockId, offset: number): StableGap;
}
export interface RowPlanPort<S extends TableState>
  extends ReadPort<S>,
    ApplyPort<S, InsertRowCommand>,
    GapPort<S> {
  rowParagraphs(count: number): readonly BlockId[];
}
export interface ColumnPlanPort<S extends TableState>
  extends ReadPort<S>,
    ApplyPort<S, InsertColumnCommand>,
    GapPort<S> {
  columns(
    state: S,
    table: TableTarget["table"],
  ): {
    readonly order: readonly ColumnId[];
    readonly columns: Readonly<Record<string, { readonly active: boolean }>>;
  };
  columnParagraph(row: BlockId): BlockId;
}
export interface ClearCellsPort<S extends TableState, W>
  extends ReadPort<S>,
    ApplyPort<S, ClearCellsCommand<W>> {
  alreadyEmpty(state: S, cells: readonly BlockId[]): boolean;
  witness(state: S, cells: readonly BlockId[]): W;
}
export function planInsertRow<S extends TableState>(
  state: S,
  range: TableEditSelection,
  port: RowPlanPort<S>,
  {
    side = "below",
    focusFirst = false,
  }: { side?: RowSide; focusFirst?: boolean } = {},
): CaretCommandPlan<S, InsertRowCommand> {
  if (!["above", "below"].includes(side))
    throw new ReviewRequired("Invalid row insertion side");
  const { table, row, cell } = insertionContext(state, port.view(state), range);
  const before =
    side === "above"
      ? row.id
      : (table.children[table.children.indexOf(row.id) + 1] ?? null);
  const intent: InsertRowCommand = {
    kind: "tableInsertRow",
    table: table.id,
    template: row.id,
    before,
    columns: [...row.children],
  };
  const next = port.apply(state, intent),
    paragraphs = port.rowParagraphs(row.children.length),
    column = focusFirst ? 0 : row.children.indexOf(cell.id);
  const target = paragraphs[column];
  if (!target) throw new ReviewRequired("Inserted row has no target paragraph");
  return { intent, state: next, after: port.gapAt(next, target, 0) };
}
export function planInsertColumn<S extends TableState>(
  state: S,
  range: TableEditSelection,
  port: ColumnPlanPort<S>,
  { side = "right" }: { side?: ColumnSide } = {},
): CaretCommandPlan<S, InsertColumnCommand> {
  if (!["left", "right"].includes(side))
    throw new ReviewRequired("Invalid column insertion side");
  const { table, row, cell } = insertionContext(state, port.view(state), range),
    view = port.columns(state, table),
    active = view.order.filter((id) => {
      const column = view.columns[id];
      if (!column) throw new ReviewRequired("Invalid table columns");
      return column.active;
    }),
    at = row.children.indexOf(cell.id),
    template = active[at];
  if (!template) throw new ReviewRequired("Invalid table columns");
  const before = side === "left" ? template : (active[at + 1] ?? null),
    intent: InsertColumnCommand = {
      kind: "tableInsertColumn",
      table: table.id,
      template,
      before,
    };
  const next = port.apply(state, intent),
    paragraph = port.columnParagraph(row.id);
  return { intent, state: next, after: port.gapAt(next, paragraph, 0) };
}
export function planNavigateCell<S extends TableState>(
  state: S,
  range: TextSelection,
  port: RowPlanPort<S>,
  { direction = 1 }: { direction?: CellDirection } = {},
): CellNavigationPlan<S> {
  if (direction !== 1 && direction !== -1)
    throw new ReviewRequired("Invalid cell direction");
  const view = port.view(state),
    { cell, cells, table } = tableContext(state, view, range),
    target = cells[cells.indexOf(cell.id) + direction];
  if (!target) {
    if (direction === 1)
      return planInsertRow(state, range, port, {
        side: "below",
        focusFirst: true,
      });
    return {
      intent: null,
      state,
      selection: captureTableBoundary(state, view, table.id),
    };
  }
  function firstText(id: BlockId): BlockId | undefined {
    const n = state.nodes[id];
    if (!n?.live) return;
    if (n.text) return id;
    for (const child of n.children || []) {
      const found = firstText(child);
      if (found) return found;
    }
  }
  const block = firstText(target);
  if (!block)
    throw new ReviewRequired(
      "Destination has no editable text; creating a paragraph is not qualified yet",
    );
  const point = { block, offset: 0 };
  return {
    intent: null,
    state,
    selection: captureRange(view, state.epoch, point, point),
  };
}
export function planClearCells<S extends TableState, W>(
  state: S,
  range: CellSelection,
  port: ClearCellsPort<S, W>,
): SelectionCommandPlan<S, ClearCellsCommand<W> | null, CellSelection> {
  const selected = resolveCellRange(state, port.view(state), range),
    cells = selected.cells.flat();
  if (port.alreadyEmpty(state, cells))
    return { intent: null, state, selection: selected };
  const intent: ClearCellsCommand<W> = {
    kind: "clearCells",
    range: selected,
    witness: port.witness(state, cells),
  };
  return { intent, state: port.apply(state, intent), selection: selected };
}
