// SPDX-License-Identifier: MPL-2.0
import type { BlockId, CharacterId, Piece, ReplicaId } from "./text.js";
import type { DisplayToken } from "./read-view.js";
import type { TextNodeKind } from "./document.js";
import type { NonEmpty } from "./content.js";
interface GapAffinity {
  readonly listAffinity?: Readonly<Record<string, "left" | "right">>;
}
export type StableGap = GapAffinity &
  (
    | {
        readonly codec: 2;
        readonly text: ReplicaId;
        readonly generation: number;
        readonly offset: number;
        readonly affinity: "left" | "right";
        readonly left: CharacterId | null;
        readonly right: CharacterId | null;
        readonly before: readonly Piece[];
        readonly after: readonly Piece[];
        readonly boundary?: never;
      }
    | { readonly codec: 3; readonly boundary: string; readonly text?: never }
  );
export interface TextPoint {
  readonly block: BlockId;
  readonly offset: number;
}
export interface RangeSlice {
  readonly block: BlockId;
  readonly type: TextNodeKind;
  readonly parent: BlockId | undefined;
  readonly from: number;
  readonly to: number;
  readonly atoms: readonly DisplayToken[];
}
export interface TextSelection {
  readonly kind?: never;
  readonly version: 1;
  readonly epoch: number;
  readonly logical?: true;
  readonly anchor: StableGap;
  readonly focus: StableGap;
  readonly start: StableGap;
  readonly end: StableGap;
  readonly backwards: boolean;
  readonly collapsed: boolean;
  readonly slices: NonEmpty<RangeSlice>;
}
export interface CellSelection {
  readonly kind: "cells";
  readonly version: 1;
  readonly epoch: number;
  readonly table: BlockId;
  readonly anchor: BlockId;
  readonly focus: BlockId;
  readonly rows: NonEmpty<BlockId>;
  readonly cells: NonEmpty<NonEmpty<BlockId>>;
}
export interface BoundarySelection {
  readonly kind: "boundary";
  readonly version: 1;
  readonly epoch: number;
  readonly parent: BlockId;
  readonly before: BlockId;
}
interface BlockSelectionBase {
  readonly kind: "blocks";
  readonly epoch: number;
  readonly parent: BlockId;
  readonly anchor: BlockId;
  readonly focus: BlockId;
  readonly backwards: boolean;
  readonly blocks: NonEmpty<BlockId>;
}
export type BlockSelection = BlockSelectionBase &
  (
    | { readonly version: 1; readonly sources?: never }
    | { readonly version: 2; readonly sources: NonEmpty<BlockId> }
  );
export type EditorSelection =
  | TextSelection
  | CellSelection
  | BoundarySelection
  | BlockSelection;
