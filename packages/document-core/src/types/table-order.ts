// SPDX-License-Identifier: MPL-2.0
import type { BlockId, ColumnId } from "./text.js";
import type { NonEmpty } from "./content.js";
export type TableAxis = "rows" | "columns";
export type TableSlot = BlockId | ColumnId;
export interface TableOrderWitness<I extends TableSlot> {
  readonly order: readonly I[];
  readonly owner: string | null;
}
export interface MoveOrder<I extends TableSlot> {
  readonly kind: "tableMove";
  readonly table: BlockId;
  readonly expected: TableOrderWitness<I>;
  readonly targets: NonEmpty<I>;
  readonly before: I | null;
}
export interface RestoreOrder<I extends TableSlot> {
  readonly kind: "restoreTableOrder";
  readonly table: BlockId;
  readonly expected: TableOrderWitness<I>;
  readonly order: readonly I[];
  readonly owner: string | null;
}
export type TableMoveCommand =
  | (MoveOrder<BlockId> & { readonly axis: "rows" })
  | (MoveOrder<ColumnId> & { readonly axis: "columns" });
export type RestoreTableOrder =
  | (RestoreOrder<BlockId> & { readonly axis: "rows" })
  | (RestoreOrder<ColumnId> & { readonly axis: "columns" });
export type TableOrderIntent = TableMoveCommand | RestoreTableOrder;
