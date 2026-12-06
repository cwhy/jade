// SPDX-License-Identifier: MPL-2.0
import type {
  BlockId,
  ReplicaId,
  Piece,
  RunId,
  Replica,
  BackingRun,
} from "../types/text.js";
import type { FormatStore, FormatCell } from "../types/formatting.js";
import type { FormatNode, TableFormatActive } from "./table-format-model.js";
import type { CellSelection } from "../types/selection.js";
import type { GridFragment, ImageContent } from "../types/content.js";
import type {
  ClearCellsCommand,
  PasteCellsCommand,
} from "../types/table-commands.js";
import type { TableBoundary } from "./table-state.js";
// A retained-content capability. Unrelated node/join metadata is preserved by
// whole-record copies; this does not declare the complete persisted schema.
type Owned<N extends FormatNode> = N & {
  readonly clearedBy?: string;
  readonly structureDeletedBy?: string;
  readonly richRetiredBy?: string;
  readonly createdBy?: string;
} & (N extends { type: "cell" }
    ? { readonly clearOwner?: string }
    : N extends { type: "image" }
      ? {
          readonly asset?: string;
          readonly alt?: string;
          readonly width?: number;
          readonly height?: number;
          readonly displayWidth?: number;
          readonly mediaSlot?: string;
          readonly imageOwner?: string;
        }
      : N extends { type: "ordered_list" }
        ? { readonly order?: number }
        : N extends { type: "paragraph" | "code" | "text_field" }
          ? { readonly language?: string }
          : {});
type Distribute<N extends FormatNode> = N extends FormatNode ? Owned<N> : never;
export type CellNode = Distribute<FormatNode>;
export interface CellJoin {
  readonly id: string;
  readonly right: BlockId;
  readonly suspendedBy?: string;
}
export interface CellMaps {
  runs: Record<string, BackingRun>;
  pendingMedia: Record<string, { readonly generation: string }>;
  nodes: Record<string, CellNode>;
  replicas: Record<string, Replica>;
  boundaries: Record<string, TableBoundary>;
  listJoins: Record<string, CellJoin>;
}
export type CellState = {
  readonly [K in keyof CellMaps]: Readonly<CellMaps[K]>;
} & { readonly formats?: FormatStore };
export interface CellHost {
  write<K extends keyof CellMaps>(key: K): CellMaps[K];
  remember(id: string, block: BlockId, offset: number): void;
  fail(message: string): Error;
}
export interface CellMembership {
  readonly id: BlockId;
  readonly children: readonly BlockId[];
  readonly owner: string | null;
}
type WitnessNode<N extends CellNode> = N extends CellNode
  ? Omit<N, "live" | "text" | "placement"> & {
      readonly pieces?: readonly Piece[];
    }
  : never;
export type ContentWitnessNode = WitnessNode<CellNode>;
export interface WitnessFormatSpan {
  readonly run: RunId;
  readonly from: number;
  readonly length: number;
  readonly format: number;
}
export interface ForestWitness {
  readonly nodes: readonly ContentWitnessNode[];
  readonly formats: {
    readonly values: readonly FormatCell[];
    readonly runs: readonly WitnessFormatSpan[];
  };
}
export interface CellWitness<P> extends ForestWitness {
  readonly version: 2;
  readonly cells: readonly CellMembership[];
  readonly presentation?: P;
}
export interface CellSnapshot {
  readonly cells: readonly CellMembership[];
  readonly nodes: readonly CellNode[];
  readonly joins: readonly CellJoin[];
}
export type ReplaceCells<P> =
  | ClearCellsCommand<CellWitness<P>>
  | PasteCellsCommand<CellWitness<P>>;
export interface RestoreClearedCells<P> {
  readonly kind: "restoreClearedCells";
  readonly cells: readonly BlockId[];
  readonly expected: CellWitness<P>;
  readonly restore: CellSnapshot;
  readonly restoreExpected: CellWitness<P>;
  readonly retirement: string;
  readonly completionOwner?: string;
  readonly restoreCompletionOwner?: string;
}
export type CellIntent<P> = ReplaceCells<P> | RestoreClearedCells<P>;
export type CellInverse<P> =
  | RestoreClearedCells<P>
  | {
      readonly kind: "batch";
      readonly intents: readonly [
        ...TableFormatActive[],
        RestoreClearedCells<P>,
      ];
    };
export interface CellPorts<S extends CellState, P> {
  presentation(state: S, cells: readonly BlockId[]): P | null;
  resolveRange(state: S, range: CellSelection): CellSelection;
  validateAssets(state: S, fragment: GridFragment): void;
  mediaShape(node: ContentWitnessNode): ContentWitnessNode;
  initializeMedia(
    node: MutableCellImage,
    block: ImageContent,
    action: string,
    write: CellHost["write"],
  ): void;
  format(
    state: S,
    command: import("../types/table-appearance.js").FormatTableCommand,
    action: string,
    host: CellHost,
  ): TableFormatActive;
  hasPendingCreatedBy(state: S, action: string): boolean;
}
export function storedCellNode(
  state: Pick<CellState, "nodes">,
  id: BlockId,
): CellNode {
  const node = state.nodes[id];
  if (!node) throw Error("Cell content is unavailable");
  return node;
}
export function storedCell(
  state: Pick<CellState, "nodes">,
  id: BlockId,
): Extract<CellNode, { type: "cell" }> {
  const node = storedCellNode(state, id);
  if (node.type !== "cell") throw Error("Cell target is unavailable");
  return node;
}
export function storedCellReplica(
  state: Pick<CellState, "replicas">,
  id: ReplicaId,
): Replica {
  const replica = state.replicas[id];
  if (!replica) throw Error("Cell text is unavailable");
  return replica;
}

export type MutableCellImage = {
  -readonly [K in keyof Extract<CellNode, { type: "image" }>]: Extract<
    CellNode,
    { type: "image" }
  >[K];
};
