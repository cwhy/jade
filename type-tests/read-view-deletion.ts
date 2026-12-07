// SPDX-License-Identifier: MPL-2.0
import type {
  Atom,
  BlockId,
  CharacterId,
  DisplayToken,
  LogicalDocumentView,
  ListMarker,
  BlockDeletePlan,
  BlockDeletePreview,
  CellSelection,
  StableGap,
} from "@cwhy/jade-core/types";
declare const token: DisplayToken,
  block: BlockId,
  view: LogicalDocumentView,
  gap: StableGap,
  cells: CellSelection;
if (token.boundary) {
  const right: BlockId = token.right;
  const newline: "\n" = token.char;
  // @ts-expect-error A display separator cannot be deleted as an owned character.
  const character: CharacterId = token.id;
  void [right, newline, character];
} else {
  const atom: Atom = token;
  void atom;
}
// @ts-expect-error Numbered markers require their displayed ordinal.
const marker: ListMarker = { id: block, type: "ordered_list" };
// @ts-expect-error Read views never permit mutation of displayed source membership.
view.group(block).blocks.push(block);
const preview: BlockDeletePreview<string> = {
  version: 1,
  kind: "blocks",
  // @ts-expect-error Cell rectangles cannot stand in for a whole-block deletion.
  range: cells,
  witness: "w",
};
declare const result: BlockDeletePlan<unknown, string>;
// @ts-expect-error A deletion result cannot contain both a caret and a block selection.
const impossible: BlockDeletePlan<unknown, string> = {
  ...result,
  after: gap,
  selection: viewCapture(),
};
declare function viewCapture(): import("@cwhy/jade-core/types").BlockSelection;
void [marker, preview, impossible];
// @ts-expect-error Authority preparation is not part of a public delete command.
const injected: import("@cwhy/jade-core/types").BlockDeleteCommand<string> = {kind: "deleteBlocks", range: viewCapture(), witness: "w", prepared: {owned: [block]}};
void injected;
