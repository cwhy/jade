// SPDX-License-Identifier: MPL-2.0
import type { ProjectedJoin } from "../types/retained.js";
import type { BlockId, Replica } from "../types/text.js";
import type { Placement } from "../types/commands.js";
import type { BlockSelection } from "../types/selection.js";
import type {
  LogicalDocumentView,
  DocumentViewNode,
  DisplayBoundary,
} from "../types/read-view.js";
import type { LanguageReadFields } from "../types/code-language.js";
import type {
  CellState,
  CellNode,
  CellJoin,
  ForestWitness,
} from "./cell-state.js";
import type { BlockDeleteCommand } from "../types/deletion.js";
export type BlockDeletionState = CellState & {
  readonly epoch: number;
  readonly joinProjection: readonly ProjectedJoin[];
  readonly creations: Readonly<
    Record<
      string,
      {
        readonly boundary?: {
          readonly anchor?: BlockId;
          readonly sourceEdge?: { readonly source: BlockId };
        };
      }
    >
  >;
};
export interface DeletionLocation {
  readonly parent: BlockId;
  readonly roots: readonly BlockId[];
  readonly previous: BlockId | null;
  readonly next: BlockId | null;
}
// Both forms occur in retained history; new multi-source commands use locations.
export type DeletionLocations =
  | { readonly location: DeletionLocation; readonly locations?: never }
  | {
      readonly locations: readonly DeletionLocation[];
      readonly location?: never;
    };
export interface DeletionPresentation {
  readonly type: DocumentViewNode["type"];
  readonly language: string | null;
  readonly codeLanguages: NonNullable<
    LanguageReadFields["codeLanguages"]
  > | null;
  readonly blocks: readonly BlockId[];
  readonly boundaries: readonly DisplayBoundary[];
}
export interface BlockDeletionWitness extends ForestWitness {
  readonly ancestry: readonly (readonly [BlockId, Placement])[];
  readonly placements: readonly (readonly [BlockId, Placement])[];
  readonly presentation: Readonly<Record<string, DeletionPresentation>>;
}
export type OwnedBlockPlan = DeletionLocations & {
  readonly range: BlockSelection;
  readonly ids: readonly BlockId[];
  readonly witness: BlockDeletionWitness;
};
export interface OriginalBlockDeletion {
  readonly range: BlockSelection;
  readonly witness: BlockDeletionWitness;
}
// Authority-only transient preparation. Never admitted from the transport payload.
export type PreparedBlockDeletion = DeletionLocations & {
  readonly original: OriginalBlockDeletion;
  readonly owned: readonly BlockId[];
};
export type BlockDeletionRecord = DeletionLocations & {
  readonly original: OriginalBlockDeletion;
  readonly range: BlockSelection;
  readonly witness: BlockDeletionWitness;
  readonly nodes: readonly CellNode[];
  readonly texts: readonly Replica[];
  readonly joins: readonly CellJoin[];
};
export interface BlockReplacement {
  readonly node: Extract<CellNode, { type: "paragraph" }>;
  readonly replica: Replica;
}
export type BlockDeletionRetired = {
  readonly kind: "blockDeletionActive";
  readonly active: false;
  readonly expected: string;
  readonly record: BlockDeletionRecord;
} & (
  | {
      readonly placeholders: readonly (BlockReplacement | null)[];
      readonly placeholder?: never;
    }
  | {
      readonly placeholder: BlockReplacement | null;
      readonly placeholders?: never;
    }
);
export interface BlockDeletionRestored {
  readonly kind: "blockDeletionActive";
  readonly active: true;
  readonly record: BlockDeletionRecord;
}
export type BlockDeletionInverse = BlockDeletionRetired | BlockDeletionRestored;
export type PreparedBlockDeleteIntent =
  | (BlockDeleteCommand<BlockDeletionWitness> & {
      readonly prepared: PreparedBlockDeletion;
    })
  | (BlockDeletionRestored & { readonly prepared: PreparedBlockDeletion })
  | BlockDeletionRetired;
export interface BlockDeletionReadPort<S extends BlockDeletionState> {
  resolveRange(state: S, range: BlockSelection): BlockSelection;
  captureRange(state: S, anchor: BlockId, focus: BlockId): BlockSelection;
  view(state: S): LogicalDocumentView;
}
