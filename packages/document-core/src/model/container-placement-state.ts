// SPDX-License-Identifier: MPL-2.0
import type { NonEmpty } from "../types/content.js";
import type { BlockId } from "../types/text.js";
import type { DocumentTopologyNode } from "../types/document.js";
import type { Placement } from "../types/commands.js";
import type { DisplaySlot } from "./display-placement-state.js";
import type { SourceSide, SourceEdge } from "./source-edge-query.js";
export interface PlacementNeighbor {
  readonly id: BlockId;
  readonly placement: Placement;
}
export interface ContainerHome {
  readonly parent: BlockId;
  readonly placement: Placement;
  readonly previous: PlacementNeighbor | null;
  readonly next: PlacementNeighbor | null;
}
export interface ContainerSlot {
  readonly home?: ContainerHome | undefined;
  readonly item: PlacementNeighbor;
  readonly previous: PlacementNeighbor | null;
  readonly next: PlacementNeighbor | null;
}
export type HomePosition =
  | {
      readonly gap: "start" | "end";
      readonly target?: never;
      readonly side?: never;
    }
  | {
      readonly gap?: never;
      readonly target: BlockId;
      readonly side: SourceSide;
    };
export type ItemPosition =
  | {
      readonly gap: "start" | "end";
      readonly side: SourceSide;
      readonly item?: never;
      readonly target?: never;
    }
  | {
      readonly gap?: never;
      readonly item: BlockId;
      readonly target: BlockId;
      readonly side: SourceSide;
    };
export interface HomePlacement {
  readonly roots: readonly BlockId[];
  readonly outer?: HomePosition | null;
}
export interface PlacementCreation {
  readonly parent: BlockId;
  readonly root: BlockId;
  readonly boundary?: {
    readonly containerEdge?: object;
    readonly sourceEdge?: Pick<SourceEdge, "source">;
    readonly anchor?: BlockId;
  };
}
export interface ContainerPlacementState<
  C extends PlacementCreation = PlacementCreation,
> {
  readonly nodes: Readonly<
    Record<
      string,
      DocumentTopologyNode & {
        readonly listInterruptions?: readonly {
          readonly roots: readonly BlockId[];
        }[];
      }
    >
  >;
  readonly creations?: Readonly<Record<string, C>>;
  readonly listFamilies?: Readonly<
    Record<
      string,
      {
        readonly kind?: string;
        readonly source: BlockId;
        readonly layout: { readonly blocks: readonly BlockId[] };
      }
    >
  >;
}
export type PlacementExtentPort<S extends ContainerPlacementState> = (
  state: S,
  parent: BlockId,
  initial: readonly BlockId[],
) => readonly BlockId[];

export interface ListInterruption {
  readonly scope: BlockId;
  readonly anchor: BlockId;
  readonly roots: NonEmpty<BlockId>;
  readonly side: SourceSide;
  readonly slot?: ContainerSlot | undefined;
}
export interface LayoutAdmissionState {
  readonly nodes: Readonly<
    Record<
      string,
      DocumentTopologyNode & { readonly listInterruptions?: unknown }
    >
  >;
}
export interface ValidatedLayoutState {
  readonly nodes: Readonly<
    Record<
      string,
      DocumentTopologyNode & {
        readonly listInterruptions?: readonly ListInterruption[] | undefined;
      }
    >
  >;
}

// Historical container witnesses may lack a slot. An observed display slot can
// only accompany a captured physical slot; admission remains in container-edge.
export type ContainerEdge = {
  readonly parent: BlockId;
  readonly scope: BlockId;
  readonly conversion: string;
} & (
  | { readonly slot?: never; readonly display?: never }
  | { readonly slot: ContainerSlot; readonly display?: DisplaySlot }
);
