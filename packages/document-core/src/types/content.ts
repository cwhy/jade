// SPDX-License-Identifier: MPL-2.0
import type { FragmentSpan } from "../fragment.js";
export type NonEmpty<T> = readonly [T, ...T[]];
export interface ParagraphContent {
  readonly type: "paragraph";
  readonly content: readonly FragmentSpan[];
  readonly language?: never;
}
export interface CodeContent {
  readonly type: "code";
  readonly content: readonly FragmentSpan[];
  readonly language?: string;
}
interface ImagePresentation {
  readonly type: "image";
  readonly alt?: string;
  readonly displayWidth?: number;
}
export type ImageContent = ImagePresentation &
  (
    | {
        readonly asset: string;
        readonly slot?: never;
        readonly width?: number;
        readonly height?: number;
      }
    | {
        readonly slot: string;
        readonly asset?: never;
        readonly width: number;
        readonly height: number;
      }
  );
export interface ListItemContent {
  readonly type: "list_item";
  readonly children: readonly [ParagraphContent, ...ContentBlock[]];
}
export interface BulletListContent {
  readonly type: "bullet_list";
  readonly children: NonEmpty<ListItemContent>;
  readonly order?: never;
}
export interface OrderedListContent {
  readonly type: "ordered_list";
  readonly children: NonEmpty<ListItemContent>;
  readonly order?: number;
}
export type ContentBlock =
  | ParagraphContent
  | CodeContent
  | ImageContent
  | BulletListContent
  | OrderedListContent;
export type RichContent = ContentBlock | ListItemContent;
export interface CellStyle {
  readonly background: string | null;
  readonly verticalAlign: "top" | "middle" | "bottom" | null;
  readonly textAlign: "left" | "center" | "right" | null;
}
export type ContentRows = NonEmpty<NonEmpty<NonEmpty<ContentBlock>>>;
export type GridFragment =
  | { readonly version: 1; readonly rows: ContentRows; readonly styles?: never }
  | {
      readonly version: 2;
      readonly rows: ContentRows;
      readonly styles: NonEmpty<NonEmpty<CellStyle>>;
    };
export interface RichSlice {
  readonly version: 1;
  readonly edges: {
    readonly start: "boundary" | "partial";
    readonly end: "boundary" | "partial";
  };
  readonly blocks: NonEmpty<ContentBlock>;
}
