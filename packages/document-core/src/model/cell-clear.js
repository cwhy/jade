// SPDX-License-Identifier: MPL-2.0
import { cellPresentationWitness } from "./source-lifecycle.js";
import { executeTableFormat } from "./table-format.js";
import { validateGridAssets } from "../grid-fragment.js";
import { resolveCellRange } from "../selection/grid.js";
import { assertRetainedAccess } from "./retained-access.js";
import * as content from "./cell-content.js";
import * as replacement from "./cell-replacement.js";
export { forestContentWitness, cellsAlreadyEmpty } from "./cell-content.js";
export const cellWitness = (state, cells) =>
  content.cellWitness(state, cells, cellPresentationWitness);
const ports = {
  // Resolve legacy callbacks on invocation so importing any cycle entry is safe.
  presentation: (...args) => cellPresentationWitness(...args),
  resolveRange: (...args) => resolveCellRange(...args),
  validateAssets: (...args) => validateGridAssets(...args),
  format: (state, intent, action, host) =>
    executeTableFormat(state, intent, action, host),
  hasPendingCreatedBy: (state, action) =>
    Object.keys(state.pendingMedia || {}).some(
      (id) => state.nodes[id]?.createdBy === action,
    ),
};
export const validateClearRequest = (state, intent) =>
  replacement.validateClearRequest(state, intent, ports);
export const executeCellClear = (state, intent, action, host) =>
  replacement.executeCellClear(state, intent, action, host, ports);
// Legacy command-field extraction stays here until the complete command union
// is migrated. The checked guard consumes explicit dependency variants.
export function assertClearTargetsAvailable(state, intent, fail) {
  if (
    ["clearCells", "pasteCells", "restoreClearedCells", "batch"].includes(
      intent.kind,
    )
  )
    return assertRetainedAccess(state, { kind: "deferred" }, fail);
  const targets = [];
  if (intent.at?.codec === 2 || intent.at?.codec === 3)
    targets.push({ kind: "gap", gap: intent.at });
  if (intent.node) targets.push({ kind: "block", block: intent.node });
  for (const block of intent.nodes || [])
    if (block) targets.push({ kind: "block", block });
  if (intent.target?.right)
    targets.push({ kind: "block", block: intent.target.right });
  if (intent.family)
    targets.push({ kind: "list-family", family: intent.family });
  if (intent.boundary)
    targets.push({ kind: "join", boundary: intent.boundary });
  return assertRetainedAccess(
    state,
    { kind: "inspect", targets, characters: intent.ids || [] },
    fail,
  );
}
