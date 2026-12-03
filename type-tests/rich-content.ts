// SPDX-License-Identifier: MPL-2.0
import { validateRichSlice } from "@cwhy/jade-core/rich-slice";
import type {
  ContentBlock,
  RichContent,
  RichSlice,
} from "@cwhy/jade-core/rich-slice";
import { validateGridFragment } from "@cwhy/jade-core/grid-fragment";
import type { GridFragment, CellStyle } from "@cwhy/jade-core/grid-fragment";
declare const source: unknown;
const slice = validateRichSlice(source);
const first: ContentBlock = slice.blocks[0];
const grid = validateGridFragment(source);
if (grid.version === 2) {
  const style: CellStyle = grid.styles[0][0];
  void style;
}
const imageInput = {
  type: "image",
  slot: "pending",
  asset: "uploaded",
  width: 80,
  height: 40,
} as const;
// @ts-expect-error A pending image cannot simultaneously claim an uploaded asset.
const image: ContentBlock = imageInput;
const missingDimensionsInput = { type: "image", slot: "pending" } as const;
// @ts-expect-error Pending images require both dimensions.
const missingDimensions: ContentBlock = missingDimensionsInput;
const detachedInput = {
  type: "list_item",
  children: [{ type: "paragraph", content: [] }],
} as const;
// @ts-expect-error Top-level content cannot be a detached list item.
const detached: ContentBlock = detachedInput;
const itemInput = {
  type: "list_item",
  children: [{ type: "code", content: [] }],
} as const;
// @ts-expect-error List items must begin with a paragraph, not code or an image.
const item: RichContent = itemInput;
const listInput = {
  type: "bullet_list",
  children: [{ type: "paragraph", content: [] }],
} as const;
// @ts-expect-error A list holds items, not direct text blocks.
const list: ContentBlock = listInput;
const paragraphInput = {
  type: "paragraph",
  content: [],
  language: "python",
} as const;
// @ts-expect-error Language applies only to code.
const paragraph: ContentBlock = paragraphInput;
const stylelessInput = {
  version: 2,
  rows: [[[{ type: "paragraph", content: [] }]]],
} as const;
// @ts-expect-error Version 2 requires a style matrix.
const styleless: GridFragment = stylelessInput;
const emptyInput = {
  version: 1,
  edges: { start: "boundary", end: "partial" },
  blocks: [],
} as const;
// @ts-expect-error A slice must contain at least one block.
const empty: RichSlice = emptyInput;
// @ts-expect-error A parser result is read-only to its consumers.
slice.blocks.push(first);
// @ts-expect-error Raw input must pass boundary validation before trusted use.
const trusted: RichSlice = source;
function exhaustive(block: RichContent): string {
  switch (block.type) {
    case "paragraph":
    case "code":
      return block.content.map((span) => span.text).join("");
    case "image":
      return block.asset ?? block.slot;
    case "bullet_list":
    case "ordered_list":
    case "list_item":
      return block.children.map(exhaustive).join("");
    default: {
      const impossible: never = block;
      return impossible;
    }
  }
}
void exhaustive(first);
