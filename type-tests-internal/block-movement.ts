// SPDX-License-Identifier: MPL-2.0
import {
  captureBlockRange,
  resolveBlockRange,
} from "../packages/document-core/src/selection/block-query.js";
import {
  planBlockMove,
  previewBlockMove,
} from "../packages/document-core/src/commands/block-move-plan.js";
import type { BlockMovePlanPort } from "../packages/document-core/src/commands/block-move-plan.js";
import type {
  DocumentTopology,
  BlockSelectionView,
  BlockId,
  BlockSelection,
  CellSelection,
  BlockMovePlan,
} from "../packages/document-core/src/types/index.js";
type State = DocumentTopology & { epoch: number };
declare const state: State,
  view: BlockSelectionView,
  id: BlockId,
  port: BlockMovePlanPort<State>,
  cells: CellSelection;
const selected: BlockSelection = captureBlockRange(state, view, id);
const resolved: BlockSelection = resolveBlockRange(state, view, selected);
const preview = previewBlockMove(state, selected, port);
const result: BlockMovePlan<State> = planBlockMove(state, selected, port, {
  preview,
  direction: "up",
});
// @ts-expect-error A cell selection cannot become a whole-block move implicitly.
planBlockMove(state, cells, port, { direction: "down" });
// @ts-expect-error Planning requires an explicit direction.
planBlockMove(state, selected, port, {});
// @ts-expect-error Block capture consumes identity endpoints, not text offsets.
captureBlockRange(state, view, { block: id, offset: 0 });
void [resolved, result];
