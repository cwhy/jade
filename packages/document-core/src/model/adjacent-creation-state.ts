// SPDX-License-Identifier: MPL-2.0
import type { BlockId, Replica } from "../types/text.js";
import type { DocumentTopologyNode } from "../types/document.js";
import type {
  SourceEdge,
  SourceSide,
  SourceBoundaryState,
} from "./source-edge-query.js";
import type { ContainerEdge } from "./container-placement-state.js";
import type {
  ExecuteBoundaryHold,
  RetainedBoundaryHold,
  DisplayBoundaryHolds,
} from "./boundary-hold-state.js";
export type AdjacentWitness =
  | { readonly sourceEdge?: never; readonly containerEdge?: never }
  | { readonly sourceEdge: SourceEdge; readonly containerEdge?: ContainerEdge };
export type AdjacentParagraphIntent = {
  readonly kind: "insertAdjacentParagraph";
  readonly block: BlockId;
  readonly side: SourceSide;
} & AdjacentWitness;
export type InsertAdjacentCode = {
  readonly kind: "insertCodeBlock";
  readonly block: BlockId;
  readonly side?: never;
} & AdjacentWitness;
export type AdjacentLeafIntent = {
  readonly kind: "insertAdjacentParagraph" | "insertCodeBlock";
  readonly block: BlockId;
  readonly side: SourceSide;
} & AdjacentWitness;
export type AdjacentNode = DocumentTopologyNode & {
  readonly clearOwner?: string;
};
export interface AdjacentCreationState extends SourceBoundaryState {
  readonly revision: number;
  readonly nodes: Readonly<Record<string, AdjacentNode>>;
  readonly replicas: Readonly<Record<string, Replica>>;
}
interface EmptyInverse {
  readonly kind: "batch";
  readonly intents: readonly [];
}
// Initial registration only: later owned contributions are a different lifecycle.
export interface AdjacentBirth {
  readonly id: string;
  readonly kind: "paragraph" | "code";
  readonly root: BlockId;
  readonly members: readonly [BlockId];
  readonly children: readonly [];
  readonly parent: BlockId;
  readonly scope: BlockId;
  readonly clearOwner: string | null;
  readonly sourceInverse: EmptyInverse;
  readonly sourceApplied: true;
  readonly contentApplied: true;
  readonly contentInverse: EmptyInverse;
  readonly holds: Readonly<Record<string, never>>;
  readonly after: null;
  readonly before: null;
  readonly boundary: {
    readonly anchor: BlockId;
    readonly side: SourceSide;
  } & AdjacentWitness;
  readonly boundaryHold?: RetainedBoundaryHold;
  readonly displayHolds?: DisplayBoundaryHolds;
  readonly acceptedAt: number;
}
interface AdjacentMaps {
  nodes: Record<string, AdjacentNode>;
  replicas: Record<string, Replica>;
}
export interface AdjacentCreationHost {
  readonly execute: ExecuteBoundaryHold;
  write<K extends keyof AdjacentMaps>(key: K): AdjacentMaps[K];
  remember(id: string, block: BlockId, offset: number): void;
  fail(message: string): Error;
  validateContainer(intent: AdjacentLeafIntent): ContainerEdge;
  reviveBoundary(block: BlockId): void;
  register(record: AdjacentBirth): void;
  attach(creation: string): void;
}
export interface CreationDeactivation {
  readonly kind: "creationActive";
  readonly creation: string;
  readonly active: false;
}
