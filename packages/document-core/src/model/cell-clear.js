// SPDX-License-Identifier: MPL-2.0
import { cellPresentationWitness } from "./source-lifecycle.js";
import { executeTableFormat } from "./table-format.js";
import { initializeFragmentMedia, mediaContentShape } from "./media.js";
import { validateGridAssets } from "../grid-fragment.js";
import { resolveCellRange } from "../selection/grid.js";
import { isImmutable } from "./immutable.js";
import { witnessCharacterAddress as splitId } from "./cell-content.js";
import * as content from "./cell-content.js";
import * as replacement from "./cell-replacement.js";
export { forestContentWitness, cellsAlreadyEmpty } from "./cell-content.js";
export const cellWitness = (state, cells) =>
  content.cellWitness(state, cells, cellPresentationWitness);
const ports = {
  presentation: cellPresentationWitness,
  resolveRange: resolveCellRange,
  validateAssets: validateGridAssets,
  mediaShape: mediaContentShape,
  initializeMedia: initializeFragmentMedia,
  format: executeTableFormat,
  hasPendingCreatedBy: (state, action) =>
    Object.keys(state.pendingMedia || {}).some(
      (id) => state.nodes[id]?.createdBy === action,
    ),
};
export const validateClearRequest = (state, intent) =>
  replacement.validateClearRequest(state, intent, ports);
export const executeCellClear = (state, intent, action, host) =>
  replacement.executeCellClear(state, intent, action, host, ports);
// Use retained piece intervals, not a second array of all character IDs. A
// weak node-map cache is reusable while ordinary live text changes; every
// retained replica dependency is checked before reusing the interval view.
const hiddenCache = new WeakMap();
function hiddenPieces(state) {
  const cached = isImmutable(state.nodes) && hiddenCache.get(state.nodes);
  if (
    cached &&
    cached.dependencies.every(([id, r]) => state.replicas[id] === r)
  )
    return cached.pieces;
  const dependencies = [],
    pieces = new Map();
  for (const n of Object.values(state.nodes))
    if ((n.clearedBy || n.structureDeletedBy || n.richRetiredBy) && n.text) {
      const r = state.replicas[n.text];
      dependencies.push([n.text, r]);
      for (const p of r.pieces) {
        if (!pieces.has(p.run)) pieces.set(p.run, []);
        pieces.get(p.run).push(p);
      }
    }
  if (isImmutable(state.nodes) && dependencies.every(([, r]) => isImmutable(r)))
    hiddenCache.set(state.nodes, { dependencies, pieces });
  return pieces;
}
export function assertClearTargetsAvailable(state, intent, fail) {
  if (
    ["clearCells", "pasteCells", "restoreClearedCells", "batch"].includes(
      intent.kind,
    )
  )
    return;
  const blocked = (id) =>
    id &&
    (state.nodes[id]?.clearedBy ||
      state.nodes[id]?.structureDeletedBy ||
      state.nodes[id]?.richRetiredBy);
  const gap = intent.at,
    block =
      gap?.codec === 3
        ? state.boundaries[gap.boundary]?.block
        : gap?.codec === 2
          ? state.replicas[gap.text]?.owner
          : null;
  const family = intent.family && state.listFamilies[intent.family];
  if (
    blocked(block) ||
    blocked(intent.node) ||
    intent.nodes?.some(blocked) ||
    blocked(intent.target?.right) ||
    blocked(family?.source) ||
    state.listJoins[intent.boundary]?.suspendedBy
  )
    throw fail(
      "Target content was cleared or structurally deleted; original action retained for recovery",
    );
  if (intent.ids?.length) {
    const pieces = hiddenPieces(state);
    if (
      intent.ids.some((id) => {
        const p = splitId(id);
        return pieces
          .get(p.run)
          ?.some((r) => p.offset >= r.from && p.offset < r.from + r.length);
      })
    )
      throw fail(
        "Target text was cleared or structurally deleted; original action retained for recovery",
      );
  }
}
