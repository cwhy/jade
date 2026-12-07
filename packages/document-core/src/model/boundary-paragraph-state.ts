// SPDX-License-Identifier: MPL-2.0
import type {
  BlockId,
  ReplicaId,
  Replica,
  CharacterId,
} from "../types/text.js";
import type { DocumentTopologyNode } from "../types/document.js";
import type { TableBoundary } from "./table-state.js";

type BoundaryMetadata<N extends DocumentTopologyNode> = N & {
  readonly retiredBy?: string;
} & (N extends { type: "table" }
    ? {
        readonly beforeParagraphs?: readonly BlockId[];
        readonly boundaryTable?: never;
        readonly boundaryParent?: never;
        readonly boundaryLifecycle?: never;
      }
    : N extends { type: "paragraph" }
      ? {
          readonly beforeParagraphs?: never;
          readonly boundaryTable?: BlockId;
          readonly boundaryParent?: BlockId;
          readonly boundaryLifecycle?: string;
        }
      : {
          readonly beforeParagraphs?: never;
          readonly boundaryTable?: never;
          readonly boundaryParent?: never;
          readonly boundaryLifecycle?: never;
        });
type Distribute<N extends DocumentTopologyNode> = N extends DocumentTopologyNode
  ? BoundaryMetadata<N>
  : never;
export type BoundaryNode = Distribute<DocumentTopologyNode>;
export type BoundaryParagraph = Extract<BoundaryNode, { type: "paragraph" }>;
export type BoundaryParagraphManifest = Omit<
  BoundaryParagraph,
  "live" | "boundaryLifecycle" | "retiredBy" | "text" | "placement"
> & { readonly placement: string | null };
export interface BoundaryParagraphMaps {
  nodes: Record<string, BoundaryNode>;
  replicas: Record<string, Replica>;
  boundaries: Record<string, TableBoundary>;
}
export type BoundaryParagraphState = {
  readonly [K in keyof BoundaryParagraphMaps]: Readonly<
    BoundaryParagraphMaps[K]
  >;
};
interface BoundaryTarget {
  readonly parent: BlockId;
  readonly table: BlockId;
}
export interface InsertBoundaryParagraph extends BoundaryTarget {
  readonly kind: "insertBoundaryParagraph";
  readonly text?: string;
}
export interface BoundaryParagraphActive extends BoundaryTarget {
  readonly kind: "boundaryParagraphActive";
  readonly block: BlockId;
  readonly active: boolean;
  readonly expected: string;
  readonly manifest: BoundaryParagraphManifest;
}
export type BoundaryParagraphIntent =
  InsertBoundaryParagraph | BoundaryParagraphActive;
export interface BoundaryTextInsert {
  readonly kind: "insert";
  readonly at: { readonly codec: 3; readonly boundary: string };
  readonly text: string;
  readonly marks: readonly [];
}
// The boundary reducer forwards the text inverse unchanged. Its generic keeps
// text-layer metadata intact without claiming to own the full text command schema.
export interface BoundaryTextInverse {
  readonly kind: "delete";
  readonly ids: readonly CharacterId[];
}
export interface BoundaryParagraphHost<I extends BoundaryTextInverse> {
  write<K extends keyof BoundaryParagraphMaps>(
    key: K,
  ): BoundaryParagraphMaps[K];
  remember(id: string, block: BlockId, offset: number): void;
  insert(intent: BoundaryTextInsert, action: string): I;
  fail(message: string): Error;
}
export type BoundaryParagraphInverse<I extends BoundaryTextInverse> =
  | BoundaryParagraphActive
  | {
      readonly kind: "batch";
      readonly intents: readonly [I, BoundaryParagraphActive];
    };
export interface BoundaryParagraphIdentities {
  readonly block: BlockId;
  readonly text: ReplicaId;
}
