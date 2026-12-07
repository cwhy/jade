// SPDX-License-Identifier: MPL-2.0
import type { BlockId, ColumnId, Replica } from "../types/text.js";
import type { CellNode, CellJoin, CellMaps, CellHost } from "./cell-state.js";
import type { TableDeletionScope } from "../types/table-deletion.js";
export type DeletionMaps = Pick<
  CellMaps,
  "nodes" | "replicas" | "boundaries" | "listJoins"
>;
export type DeletionState = {
  readonly [K in keyof DeletionMaps]: Readonly<DeletionMaps[K]>;
};
export interface DeletionHost extends Pick<CellHost, "remember" | "fail"> {
  write<K extends keyof DeletionMaps>(key: K): DeletionMaps[K];
}
export type DeletedCellAttributes = Omit<
  Extract<CellNode, { type: "cell" }>,
  "children" | "clearOwner"
>;
interface DeletionSnapshot<W> {
  readonly table: BlockId;
  readonly parent: BlockId;
  readonly cells: readonly BlockId[];
  readonly nodes: readonly CellNode[];
  readonly rows: readonly BlockId[];
  readonly columns: readonly ColumnId[];
  readonly grid: readonly (readonly BlockId[])[];
  readonly witness: W;
  readonly attributes: readonly DeletedCellAttributes[];
  readonly joins: readonly CellJoin[];
  readonly texts: readonly Replica[];
}
export type WholeDeletion<W> = DeletionSnapshot<W> &
  TableDeletionScope & { readonly whole: true };
export type PartialDeletion<W> = DeletionSnapshot<W> &
  Exclude<TableDeletionScope, { axis: "table" }> & { readonly whole: false };
export type DeletionRecord<W> = WholeDeletion<W> | PartialDeletion<W>;
export interface ReplacementParagraph {
  readonly id: BlockId;
  readonly retirement?: never;
}
export interface RetiredReplacement {
  readonly id: BlockId;
  readonly retirement: string;
}
interface ActiveBase {
  readonly kind: "tableDeletionActive";
  readonly expected: string;
}
export type TableDeletionActive<W> = ActiveBase &
  (
    | {
        readonly active: false;
        readonly record: WholeDeletion<W>;
        readonly placeholder: ReplacementParagraph;
      }
    | {
        readonly active: true;
        readonly record: WholeDeletion<W>;
        readonly placeholder: RetiredReplacement;
      }
    | {
        readonly active: boolean;
        readonly record: PartialDeletion<W>;
        readonly placeholder: null;
      }
  );
