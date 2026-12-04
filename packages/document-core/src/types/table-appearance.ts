// SPDX-License-Identifier: MPL-2.0
import type { BlockId, ColumnId } from "./text.js";
import type { CellStyle, NonEmpty } from "./content.js";
export interface RowSizeWitness {
  readonly table: BlockId;
  readonly row: BlockId;
  readonly height: number | null;
  readonly owner: string | null;
}
export interface ColumnSizeValue {
  readonly id: BlockId;
  readonly width: readonly [number] | null;
  readonly owner: string | null;
}
export interface ColumnSizeWitness {
  readonly table: BlockId;
  readonly column: ColumnId;
  readonly rows: NonEmpty<BlockId>;
  readonly cells: NonEmpty<BlockId>;
  readonly widths: NonEmpty<ColumnSizeValue>;
}
export interface ResizeRowCommand {
  readonly kind: "tableResizeRow";
  readonly table: BlockId;
  readonly row: BlockId;
  readonly height: number | null;
  readonly expected: RowSizeWitness;
}
export interface ResizeColumnCommand {
  readonly kind: "tableResizeColumn";
  readonly table: BlockId;
  readonly column: ColumnId;
  readonly width: number;
  readonly expected: ColumnSizeWitness;
}
type NonEmptyPatch<T> = {
  [K in keyof T]: Pick<T, K> & Partial<Omit<T, K>>;
}[keyof T];
export type CellStylePatch = NonEmptyPatch<CellStyle> & {
  readonly headerRow?: never;
};
export type HeaderStylePatch = { readonly headerRow: boolean | null } & {
  readonly [K in keyof CellStyle]?: never;
};
export type TableStylePatch = CellStylePatch | HeaderStylePatch;
export interface FormatTableCommand {
  readonly kind: "tableFormat";
  readonly table: BlockId;
  readonly targets: readonly [BlockId, ...BlockId[]];
  readonly patch: TableStylePatch;
}
