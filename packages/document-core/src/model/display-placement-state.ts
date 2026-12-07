// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
import type {
  DocumentTopologyNode,
  BlockSelectionView,
} from "../types/document.js";
import type { SectionSource } from "../types/movement.js";
import type { Placement } from "../types/commands.js";
import type { SourceBoundaryState, SourceEdge } from "./source-edge-query.js";
import type { HomePosition } from "./container-placement-state.js";
export interface RetainedSectionPlacement {
  readonly id: string;
  readonly active: boolean;
  readonly parent: BlockId;
  readonly section: SectionSource;
}
export interface DisplayPlacementState extends SourceBoundaryState {
  readonly root: BlockId;
  readonly nodes: Readonly<
    Record<
      string,
      DocumentTopologyNode & {
        readonly sectionMoves?: readonly RetainedSectionPlacement[];
      }
    >
  >;
}
export interface DisplayReference {
  readonly node: BlockId;
  readonly edge: SourceEdge | null;
  readonly move: string | null;
  readonly placement: Placement;
}
export type DisplaySlot = { readonly after: string } & (
  | {
      readonly preferred: "previous";
      readonly previous: DisplayReference;
      readonly next: DisplayReference | null;
    }
  | {
      readonly preferred: "next";
      readonly previous: DisplayReference | null;
      readonly next: DisplayReference;
    }
);
export type DisplayPosition = HomePosition;
export type DisplayPlacementView = BlockSelectionView;
export interface ObservedPlacement {
  readonly observed?: DisplaySlot | null;
  readonly outer?: HomePosition | null;
  readonly roots: readonly BlockId[];
  readonly rank: number;
}
