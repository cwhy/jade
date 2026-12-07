// SPDX-License-Identifier: MPL-2.0
import type { DocumentTopologyNode, ContainerNode } from "../types/document.js";
import type { BlockId, Replica } from "../types/text.js";
import type { StableGap, TextPoint } from "../types/selection.js";
import type {
  PendingImage,
  RetainedImageFields,
  ImageBoundary,
} from "../types/media.js";
type Media<N extends DocumentTopologyNode> = N extends DocumentTopologyNode
  ? N & {
      readonly createdBy?: string;
      readonly retiredBy?: string;
    } & (N extends { type: "image" }
        ? RetainedImageFields
        : { readonly [K in keyof RetainedImageFields]?: never })
  : never;
export type MediaNode = Media<DocumentTopologyNode>;
export type MediaImage = Extract<MediaNode, { type: "image" }>;
export interface MediaMaps {
  nodes: Record<string, MediaNode>;
  pendingMedia: Record<string, PendingImage>;
}
export interface MediaState {
  readonly nodes: Readonly<MediaMaps["nodes"]>;
  readonly pendingMedia?: Readonly<MediaMaps["pendingMedia"]>;
  readonly replicas: Readonly<Record<string, Replica>>;
}
export interface MediaAdmission {
  resolve(at: StableGap): TextPoint;
  fail(message: string): Error;
}
export interface MediaHost extends MediaAdmission {
  write<K extends keyof MediaMaps>(key: K): MediaMaps[K];
  presenceBoundary?(
    image: BlockId,
    parent: BlockId,
  ): ImageBoundary | null | undefined;
}
export type MediaParent = Extract<
  ContainerNode,
  { type: "doc" | "cell" | "list_item" }
>;
export type MutableImage = { -readonly [K in keyof MediaImage]: MediaImage[K] };
