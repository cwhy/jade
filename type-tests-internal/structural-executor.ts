// SPDX-License-Identifier: MPL-2.0
import { executeTree } from "../packages/document-core/src/model/tree.js";
import { captureRange } from "../packages/document-core/src/selection/text-query.js";
import {
  captureCellRange,
  captureTableBoundary,
} from "../packages/document-core/src/selection/grid-query.js";
import type {
  DocumentTopology,
  NodeMap,
  DocumentReadView,
} from "../packages/document-core/src/types/document.js";
import type {
  TreeCommand,
  TreeInverse,
} from "../packages/document-core/src/types/commands.js";
import type { BlockId } from "../packages/document-core/src/types/text.js";
import type {
  TextSelection,
  CellSelection,
  BoundarySelection,
} from "../packages/document-core/src/types/selection.js";
declare const state: DocumentTopology & { epoch: number },
  nodes: NodeMap,
  view: DocumentReadView,
  id: BlockId,
  command: TreeCommand;
const inverse: TreeInverse = executeTree(state, command, "action", {
  write: () => nodes,
  fail: (message) => Error(message),
});
const text: TextSelection = captureRange(
  view,
  state.epoch,
  { block: id, offset: 0 },
  { block: id, offset: 0 },
);
const cells: CellSelection = captureCellRange(state, view, id, id);
const boundary: BoundarySelection = captureTableBoundary(state, view, id);
// @ts-expect-error Text queries cannot receive cell endpoints instead of text gaps.
const invalid: TextSelection = cells;
const missingLocation = {
  kind: "treeRestore",
  mode: "wrap",
  node: id,
  expected: null,
  children: [],
} as const;
// @ts-expect-error Restoring a wrapper requires its original location.
const inverseWithoutLocation: TreeInverse = missingLocation;
void [inverse, text, boundary];
