// SPDX-License-Identifier: MPL-2.0
import type { BlockId, ColumnId, ReplicaId, Replica } from "../types/text.js";
import type { DocumentTopologyNode } from "../types/document.js";
import type {
  InsertRowCommand,
  InsertColumnCommand,
} from "../types/table-commands.js";
// The retained table capability, not the complete persisted document schema.
// Unrelated node/anchor metadata survives copy-on-write spreads unchanged.
export interface RetainedColumn {
  readonly id: ColumnId;
  readonly active: boolean;
  readonly cells: Readonly<Record<string, BlockId>>;
  readonly owner?: string;
  readonly lifecycle?: string;
  readonly retiredBy?: string;
  readonly structureDeletedBy?: string;
}
export type ColumnMap = Record<string, RetainedColumn>;
type Retained<N extends DocumentTopologyNode> = N & {
  readonly retiredBy?: string;
} & (N extends { type: "table" }
    ? {
        readonly tableCreationOwner?: string;
        readonly rowOrder?: readonly BlockId[];
        readonly rowOrderOwner?: string;
        readonly columnOrderOwner?: string;
      } & (
        | { readonly columnOrder?: never; readonly columns?: never }
        | {
            readonly columnOrder: readonly ColumnId[];
            readonly columns: Readonly<ColumnMap>;
          }
      )
    : N extends { type: "row" }
      ? {
          readonly rowOwnerTable?: BlockId;
          readonly rowLifecycle?: string;
          readonly minHeight?: number;
          readonly heightOwner?: string;
        }
      : N extends { type: "cell" }
        ? {
            readonly colwidth?: readonly number[];
            readonly widthOwner?: string;
          }
        : {});
type Distribute<N extends DocumentTopologyNode> = N extends DocumentTopologyNode
  ? Retained<N>
  : never;
export type TableNode = Distribute<DocumentTopologyNode>;
export type Table = Extract<TableNode, { type: "table" }>;
export type Row = Extract<TableNode, { type: "row" }>;
export interface TableBoundary {
  readonly block: BlockId;
  readonly retiredBy?: string;
}
export interface TableMaps {
  nodes: Record<string, TableNode>;
  replicas: Record<string, Replica>;
  boundaries: Record<string, TableBoundary>;
}
export type TableState = {
  readonly [K in keyof TableMaps]: Readonly<TableMaps[K]>;
};
export interface TableHost {
  write<K extends keyof TableMaps>(key: K): TableMaps[K];
  remember(id: string, block: BlockId, offset: number): void;
  fail(message: string): Error;
}
// Style/language history normalization remains a separate capability. The full
// resulting value is compared exactly; this is only the identity needed here.
export interface TableManifest {
  readonly id: BlockId;
  readonly text?: ReplicaId;
}
export interface ShapePort {
  shape(node: TableNode): TableManifest;
  logicalShape(node: TableNode | TableManifest): TableManifest;
}
interface ActiveBase {
  readonly table: BlockId;
  readonly active: boolean;
  readonly expected: string;
  readonly orderOwner: string | null;
  readonly manifest: readonly TableManifest[];
  readonly texts: readonly ReplicaId[];
}
export interface RowActive extends ActiveBase {
  readonly kind: "tableRowActive";
  readonly row: BlockId;
}
export interface ColumnActive extends ActiveBase {
  readonly kind: "tableColumnActive";
  readonly column: ColumnId;
  readonly rows: readonly BlockId[];
}
export type RowIntent = InsertRowCommand | RowActive;
export type ColumnIntent = InsertColumnCommand | ColumnActive;

// Both axes retire/restore the same owned nodes, replicas and retained anchors.
// Callers validate their distinct identity/dependency rules before invoking this.
export function setTableContentActive(
  state: TableState,
  manifest: readonly TableManifest[],
  texts: readonly ReplicaId[],
  active: boolean,
  action: string,
  write: TableHost["write"],
): void {
  const blocks = new Set(manifest.filter((n) => n.text).map((n) => n.id));
  for (const original of manifest) {
    const old = state.nodes[original.id];
    if (!old) throw Error("Missing retained table node");
    const next = { ...old, live: active };
    if (active) delete next.retiredBy;
    else next.retiredBy = action;
    write("nodes")[original.id] = next;
  }
  for (const id of texts) {
    const replica = state.replicas[id];
    if (!replica) throw Error("Missing retained table replica");
    write("replicas")[id] = { ...replica, retired: !active };
  }
  for (const [id, cut] of Object.entries(state.boundaries))
    if (blocks.has(cut.block)) {
      const next = { ...cut };
      if (active) delete next.retiredBy;
      else next.retiredBy = action;
      write("boundaries")[id] = next;
    }
}

export function storedNode(
  state: Pick<TableState, "nodes">,
  id: BlockId,
): TableNode {
  const node = state.nodes[id];
  if (!node) throw Error("Missing retained table node");
  return node;
}
export function storedRow(state: Pick<TableState, "nodes">, id: BlockId): Row {
  const node = storedNode(state, id);
  if (node.type !== "row") throw Error("Invalid retained row identity");
  return node;
}
export function storedTable(
  state: Pick<TableState, "nodes">,
  id: BlockId,
): Table {
  const node = storedNode(state, id);
  if (node.type !== "table") throw Error("Invalid retained table identity");
  return node;
}
export function retainedColumn(
  columns: Readonly<ColumnMap>,
  id: ColumnId,
): RetainedColumn {
  const column = columns[id];
  if (!column) throw Error("Missing retained column identity");
  return column;
}
export function columnRegistry(table: Table): Readonly<ColumnMap> {
  if (!table.columns) throw Error("Missing retained column registry");
  return table.columns;
}
