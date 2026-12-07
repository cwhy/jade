// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "./text.js";
import type { StableGap } from "./selection.js";
export type ImageMime = "image/png" | "image/jpeg" | "image/webp" | "image/gif";
export interface ImageDimensions {
  readonly width: number;
  readonly height: number;
}
export interface ImageInsert extends ImageDimensions {
  readonly kind: "imageInsert";
  readonly at: StableGap;
  readonly slot: string;
}
export interface ImageComplete extends ImageDimensions {
  readonly kind: "imageComplete";
  readonly image: BlockId;
  readonly generation: string;
  readonly asset: string;
  readonly mime: ImageMime;
  readonly bytes: number;
}
export interface ImageDelete {
  readonly kind: "imageDelete";
  readonly image: BlockId;
}
// A before boundary takes precedence. An after boundary may also be retained as
// provenance; existing inverses deliberately preserve both when provided.
export type ImageBoundary =
  | { readonly before: BlockId; readonly after?: BlockId | null }
  | { readonly before?: never; readonly after: BlockId | null };
export type ImagePresence = ImageBoundary & {
  readonly kind: "imagePresence";
  readonly image: BlockId;
  readonly parent: BlockId;
  readonly active: boolean;
  readonly expected?: string | null;
  readonly sizeOwner?: string | null;
  readonly owner?: string | null;
};
export interface MediaNoop {
  readonly kind: "mediaNoop";
}
export type MediaCommand = ImageInsert | ImageComplete | ImageDelete;
export type MediaIntent = MediaCommand | ImagePresence | MediaNoop;
export type MediaInverse = ImagePresence | MediaNoop;
// Sparse ledger: null fences a retained/deleted slot. Live/retained consistency
// spans two collections and is validated at the state boundary.
export interface PendingImage {
  readonly generation: string | null;
}
export interface RetainedImageFields {
  readonly asset?: string;
  readonly assetDescriptor?: {
    readonly mime: ImageMime;
    readonly bytes: number;
  } & ImageDimensions;
  readonly alt?: string;
  readonly width?: number;
  readonly height?: number;
  readonly displayWidth?: number;
  readonly mediaSlot?: string;
  readonly imageOwner?: string;
  readonly imageSizeOwner?: string;
  readonly imageGeneration?: string;
}

export interface ImageSizeWitness {
  readonly image: BlockId;
  readonly parent: BlockId;
  readonly asset: string;
  readonly presence: string | null;
  readonly width: number;
  readonly height: number;
  readonly displayWidth: number | null;
  readonly owner: string | null;
}
export interface ImageResizeCommand {
  readonly kind: "imageResize";
  readonly image: BlockId;
  readonly expected: ImageSizeWitness;
  readonly width: number;
}
export interface RestoreImageSize {
  readonly kind: "restoreImageSize";
  readonly image: BlockId;
  readonly expected: ImageSizeWitness;
  readonly value: {
    readonly width: number | null;
    readonly owner: string | null;
  };
}
