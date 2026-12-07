// SPDX-License-Identifier: MPL-2.0
// Storage capabilities, not a declaration of the complete document schema.
// Backing marks remain opaque here: clipboard normalization and formatting
// admission own their validation, including historical representations.
declare const identity: unique symbol;
export type BlockId = string & { readonly [identity]: "block" };
export type ColumnId = string & { readonly [identity]: "column" };
export type ReplicaId = string & { readonly [identity]: "replica" };
export type RunId = string & { readonly [identity]: "run" };
export type CharacterId = string & { readonly [identity]: "character" };
export interface Piece {
  readonly run: RunId;
  readonly from: number;
  readonly length: number;
}
export interface Atom {
  readonly id: CharacterId;
  readonly char: string;
  readonly marks: readonly unknown[];
}
export interface MarkRange {
  readonly from: number;
  readonly length: number;
  readonly marks: readonly unknown[];
}
export interface BackingRun {
  readonly chars: readonly string[];
  readonly formats: readonly MarkRange[];
}
export type BackingRuns = Readonly<Record<string, BackingRun | undefined>>;
export interface Replica {
  readonly id: ReplicaId;
  readonly generation: number;
  readonly owner: BlockId;
  readonly retired: boolean;
  readonly origin: string;
  readonly pieces: readonly Piece[];
  readonly length: number;
}
export interface TextOwnershipState {
  readonly runs: BackingRuns;
  readonly replicas: Readonly<Record<string, Replica | undefined>>;
  readonly nodes: Readonly<
    Record<
      string,
      {
        readonly id: BlockId;
        readonly live: boolean;
        readonly text?: ReplicaId;
      }
    >
  >;
}
export interface OwnershipRange extends Piece {
  block: BlockId;
  offset: number;
}
export interface CharacterLocation {
  block: BlockId;
  offset: number;
  atom: Atom;
}
export interface LocationIndex {
  has(id: unknown): boolean;
  get(id: unknown): CharacterLocation | undefined;
}
