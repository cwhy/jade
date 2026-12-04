// SPDX-License-Identifier: MPL-2.0
import type {
  BlockId,
  BlockSelection,
  TextSelection,
  BlockMovePreview,
  BlockMoveCommand,
  BlockMovePlan,
  MoveDirection,
} from "@cwhy/jade-core/types";
declare const id: BlockId,
  blocks: BlockSelection,
  text: TextSelection,
  preview: BlockMovePreview;
// @ts-expect-error Movement directions are a closed vocabulary.
const sideways: MoveDirection = "left";
const textPlan = { intent: null, state: {}, selection: text };
// @ts-expect-error A move plan keeps a structural selection, not a text caret.
const wrongSelection: BlockMovePlan<object> = textPlan;
const emptyBatch = { kind: "batch", intents: [] } as const;
// @ts-expect-error A move batch must contain a structural move.
const empty: BlockMoveCommand = emptyBatch;
const incomplete = {
  kind: "section",
  range: blocks,
  parent: id,
  up: true,
  down: false,
} as const;
// @ts-expect-error A section preview needs captured section commands.
const missingMoves: BlockMovePreview = incomplete;
if (preview.kind === "section") {
  // @ts-expect-error Section moves do not masquerade as stored sibling moves.
  preview.roots;
} else {
  const first: BlockId = preview.roots[0];
  // @ts-expect-error Stored-sibling previews do not carry section commands.
  preview.moves;
  void first;
}
void [sideways, wrongSelection, empty, missingMoves];
