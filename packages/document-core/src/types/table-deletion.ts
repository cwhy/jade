// SPDX-License-Identifier: MPL-2.0
import type { BlockId, ColumnId } from "./text.js";
import type { NonEmpty } from "./content.js";
import type { CellSelection } from "./selection.js";
export type TableDeletionAxis = "rows" | "columns" | "table";
export interface TableGeometry {
  readonly rows: readonly BlockId[];
  readonly cells: readonly (readonly BlockId[])[];
  readonly widths: readonly (readonly (readonly number[] | null)[])[];
}
export type TableDeletionScope =
  | {
      readonly axis: "rows";
      readonly targets: NonEmpty<BlockId>;
      readonly whole: boolean;
    }
  | {
      readonly axis: "columns";
      readonly targets: NonEmpty<ColumnId>;
      readonly whole: boolean;
    }
  | {
      readonly axis: "table";
      readonly targets: readonly [BlockId];
      readonly whole: true;
    };
export type TableDeletionPlan<W> = TableDeletionScope & {
  readonly range: CellSelection;
  readonly geometry: TableGeometry;
  readonly witness: W;
  readonly empty: boolean;
  readonly top: number;
  readonly left: number;
};
export interface TableDeleteCommand<W> {
  readonly kind: "tableDelete";
  readonly axis: TableDeletionAxis;
  readonly selection: CellSelection;
  readonly geometry: TableGeometry;
  readonly witness: W;
}
