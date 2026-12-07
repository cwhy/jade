// SPDX-License-Identifier: MPL-2.0
import type { BlockId, ColumnId } from "./text.js";
import type {
  TextSelection,
  CellSelection,
  BoundarySelection,
  StableGap,
} from "./selection.js";
export type TableEditSelection = TextSelection | CellSelection;
export type RowSide = "above" | "below";
export type ColumnSide = "left" | "right";
export type CellDirection = 1 | -1;
export interface CreateTableCommand {
  readonly kind: "tableCreate";
  readonly at: StableGap;
  readonly rows: number;
  readonly columns: number;
}
export interface InsertRowCommand {
  readonly kind: "tableInsertRow";
  readonly table: BlockId;
  readonly template: BlockId;
  readonly before: BlockId | null;
  readonly columns: readonly BlockId[];
}
export interface InsertColumnCommand {
  readonly kind: "tableInsertColumn";
  readonly table: BlockId;
  readonly template: ColumnId;
  readonly before: ColumnId | null;
}
export interface ClearCellsCommand<W> {
  readonly kind: "clearCells";
  readonly range: CellSelection;
  readonly witness: W;
}
// These planners choose one result destination. Commands such as code indent
// retain a separate anchor/fallback contract and are not falsely included here.
export interface CaretCommandPlan<S, I> {
  readonly intent: I;
  readonly state: S;
  readonly after: StableGap;
  readonly selection?: never;
}
export interface SelectionCommandPlan<S, I, R> {
  readonly intent: I;
  readonly state: S;
  readonly selection: R;
  readonly after?: never;
}
export type CellNavigationPlan<S> =
  | CaretCommandPlan<S, InsertRowCommand>
  | SelectionCommandPlan<S, null, TextSelection | BoundarySelection>;

export interface PasteCellsCommand<W> {
  readonly kind: "pasteCells";
  readonly range: CellSelection;
  readonly witness: W;
  readonly fragment: import("./content.js").GridFragment;
}
