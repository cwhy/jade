// SPDX-License-Identifier: MPL-2.0
import type { BlockId, ReplicaId } from "../types/text.js";
import type { StableGap, TextPoint } from "../types/selection.js";
import type { CreateTableCommand } from "../types/table-commands.js";
import type { TableNode, TableHost } from "./table-state.js";
type Manifest<N extends TableNode> = N extends TableNode
  ? Omit<N, "live" | "retiredBy" | "tableCreationOwner">
  : never;
export type TableCreationManifest = Manifest<TableNode>;
export interface TableCreationActive {
  readonly kind: "tableCreationActive";
  readonly table: BlockId;
  readonly parent: BlockId;
  readonly after: BlockId;
  readonly active: boolean;
  readonly expected: string;
  readonly texts: readonly ReplicaId[];
  readonly manifest: readonly TableCreationManifest[];
}
export type TableCreationIntent = CreateTableCommand | TableCreationActive;
export interface TableCreationHost extends TableHost {
  resolve(at: StableGap): TextPoint;
}
