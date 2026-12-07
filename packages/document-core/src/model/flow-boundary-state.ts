// SPDX-License-Identifier: MPL-2.0
import type { DeepReadonly } from "./immutable.js";
import type { BlockId, Replica } from "../types/text.js";
import type { StableGap, TextPoint } from "../types/selection.js";
import type { ContainerNode, DocumentTopologyNode } from "../types/document.js";
import type { NonEmpty } from "../types/content.js";
import type {
  RetainedBoundaryCut,
  BoundaryActive,
} from "./boundary-retention-state.js";
import type { FlowRegion, FlowHomePin } from "./flow-regions.js";
import type { BoundaryRepartitionPlan } from "./boundary-repartition-plan.js";
import type { SeparatedPlacement } from "./flow-restoration-plan.js";
import type { PartitionCommand } from "./flow-family-query.js";
import type { ErasureRead } from "./boundary-order-query.js";
import type { StructuralBoundary } from "./boundary-recording.js";
import type { NeighborChunkRead } from "./neighbor-storage.js";

// Working capabilities for an admitted partition operation. Unknown persisted
// state must pass admission separately; extra legacy fields survive cloning.
export type FlowExecutionCut = RetainedBoundaryCut & {
  readonly marker: string;
  region?: BlockId;
  wrapper?: BlockId;
  readonly separatedPlacement?: SeparatedPlacement;
};
export interface FlowExecutionFamily {
  readonly id: string;
  kind?: string;
  readonly source: BlockId;
  readonly parent?: BlockId;
  order: string[];
  cuts: Record<string, FlowExecutionCut>;
  layout: { readonly blocks: NonEmpty<BlockId>; readonly home: number };
  homePins?: FlowHomePin[];
  regions?: FlowRegion[];
  flowRegions?: readonly FlowRegion[];
}
export type FlowExecutionNode = DocumentTopologyNode & {
  readonly retiredBy?: string;
};
interface FlowWriteTables {
  nodes: Record<string, FlowExecutionNode>;
  listFamilies: Record<string, FlowExecutionFamily>;
  boundaries: Record<string, StructuralBoundary>;
  neighborChunks: Record<string, readonly BlockId[]>;
}
export interface FlowExecutionState extends NeighborChunkRead, ErasureRead {
  readonly root: BlockId;
  readonly nodes: Readonly<FlowWriteTables["nodes"]>;
  readonly listFamilies: Readonly<
    Record<string, DeepReadonly<FlowExecutionFamily>>
  >;
  readonly boundaries: Readonly<FlowWriteTables["boundaries"]>;
  readonly replicas: Readonly<Record<string, Replica>>;
}
export interface FlowExecutionHost {
  parent(id: BlockId): ContainerNode | null | undefined;
  resolve(gap: StableGap): TextPoint;
  fail(message: string): Error;
  write<K extends keyof FlowWriteTables>(field: K): FlowWriteTables[K];
  remember(
    marker: string,
    block: BlockId,
    offset: number,
    gap: StableGap,
  ): void;
  repartition(
    sources: readonly BlockId[],
    segments: BoundaryRepartitionPlan["segments"],
    action: string,
    markers: BoundaryRepartitionPlan["markers"],
  ): void;
}
export type OrdinaryPartition = (
  state: FlowExecutionState,
  intent: PartitionCommand,
  action: string,
  host: FlowExecutionHost,
) => BoundaryActive;
