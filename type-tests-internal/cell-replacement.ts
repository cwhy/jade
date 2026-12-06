// SPDX-License-Identifier: MPL-2.0
import type {
  CellHost,
  CellSnapshot,
  CellWitness,
  RestoreClearedCells,
  CellInverse,
  CellPorts,
  CellState,
} from "../packages/document-core/src/model/cell-state.js";
import type { BlockId } from "../packages/document-core/src/types/text.js";
import {
  cellWitness,
  snapshotCells,
} from "../packages/document-core/src/model/cell-content.js";
import { executeCellClear } from "../packages/document-core/src/model/cell-replacement.js";
type Presentation = { readonly revision: string };
declare const state: CellState,
  ids: readonly BlockId[],
  host: CellHost,
  ports: CellPorts<CellState, Presentation>,
  restore: RestoreClearedCells<Presentation>;
const witness: CellWitness<Presentation> = cellWitness(
  state,
  ids,
  ports.presentation,
);
const snapshot: CellSnapshot = snapshotCells(state, ids);
const result: CellInverse<Presentation> = executeCellClear(
  state,
  restore,
  "undo",
  host,
  ports,
);
void snapshot;
void result;
const wrongSnapshot: RestoreClearedCells<Presentation> = {
  ...restore,
  // @ts-expect-error A compact content witness is not a retained snapshot to restore.
  restore: witness,
};
const wrongPresentation: CellWitness<Presentation> = {
  ...witness,
  // @ts-expect-error Presentation provenance retains its authority type.
  presentation: { revision: 3 },
};
// @ts-expect-error Restore batches must end with the content inverse, not styles alone.
const emptyBatch: CellInverse<Presentation> = { kind: "batch", intents: [] };
// @ts-expect-error Retained snapshot nodes are immutable.
snapshot.nodes.push({});
// @ts-expect-error Cell hosts cannot write arbitrary document-wide state.
host.write("effects");
// @ts-expect-error Run storage cannot accept node records.
host.write("runs").invalid = { id: "node", type: "paragraph", live: true };
