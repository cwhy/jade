// SPDX-License-Identifier: MPL-2.0
import { pasteCellContent } from "./cell-paste-content.js";
import { validateGridFragment } from "../grid-fragment.js";
import { createReplica } from "../text/pieces.js";
import type { BlockId, ReplicaId } from "../types/text.js";
import type { TableFormatActive } from "./table-format-model.js";
import type {
  CellState,
  CellHost,
  CellPorts,
  CellIntent,
  CellInverse,
  CellWitness,
  ReplaceCells,
  RestoreClearedCells,
} from "./cell-state.js";
import { storedCell, storedCellNode, storedCellReplica } from "./cell-state.js";
import {
  cellWitness,
  cellsAlreadyEmpty,
  snapshotCells,
} from "./cell-content.js";
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
const clone = <T>(value: T): T => structuredClone(value);
function sameWitness<S extends CellState, P>(
  a: CellWitness<P>,
  b: CellWitness<P>,
  completionOwner: string | undefined,
  mediaShape: CellPorts<S, P>["mediaShape"],
): boolean {
  const shape = (node: CellWitness<P>["nodes"][number]) =>
    completionOwner && node.createdBy === completionOwner
      ? mediaShape(node)
      : node;
  return same(
    { ...a, nodes: a.nodes.map(shape) },
    { ...b, nodes: b.nodes.map(shape) },
  );
}
export function validateClearRequest<S extends CellState, P>(
  state: S,
  intent: ReplaceCells<P>,
  ports: CellPorts<S, P>,
) {
  const range = ports.resolveRange(state, intent.range),
    cells = range.cells.flat();
  if (!same(cellWitness(state, cells, ports.presentation), intent.witness))
    throw Error("Selected cell content changed; review clear again");
  if (intent.kind === "pasteCells") {
    const f = validateGridFragment(intent.fragment);
    ports.validateAssets(state, f);
    if (
      f.rows.length !== range.cells.length ||
      f.rows[0].length !== range.cells[0].length
    )
      throw Error("Paste rectangle dimensions differ");
  }
  return cells;
}
function retire(
  state: CellState,
  ids: readonly BlockId[],
  token: string,
  write: CellHost["write"],
) {
  for (const id of ids) {
    const n = storedCellNode(state, id);
    write("nodes")[id] = {
      ...n,
      live: false,
      retiredBy: token,
      clearedBy: token,
    };
    if (n.text)
      write("replicas")[n.text] = {
        ...storedCellReplica(state, n.text),
        retired: true,
      };
  }
  const set = new Set(ids);
  for (const [id, cut] of Object.entries(state.boundaries))
    if (set.has(cut.block))
      write("boundaries")[id] = { ...cut, retiredBy: token };
  for (const [id, j] of Object.entries(state.listJoins))
    if (set.has(j.right)) write("listJoins")[id] = { ...j, suspendedBy: token };
}
export function executeCellClear<S extends CellState, P>(
  state: S,
  intent: CellIntent<P>,
  action: string,
  { write, remember, fail }: CellHost,
  ports: CellPorts<S, P>,
): CellInverse<P> {
  const cells =
    intent.kind === "clearCells"
      ? intent.range.cells
          .flat()
          .filter((id) => !cellsAlreadyEmpty(state, [id]))
      : intent.kind === "pasteCells"
        ? intent.range.cells.flat()
        : intent.cells;
  if (!cells.length) throw fail("Selected cells are already empty");
  if (
    !["clearCells", "pasteCells", "restoreClearedCells"].includes(intent.kind)
  )
    throw fail("Unknown cell lifecycle");
  if (intent.kind === "restoreClearedCells") {
    if (
      !sameWitness(
        cellWitness(state, cells, ports.presentation),
        intent.expected,
        intent.completionOwner,
        ports.mediaShape,
      )
    )
      throw fail(
        "Cleared cells have new content or structure; Undo cannot overwrite it",
      );
    for (const n of intent.restore.nodes) {
      const current = state.nodes[n.id];
      if (current?.live || current?.clearedBy !== intent.retirement)
        throw fail("Retained cell content lifecycle changed");
    }
    for (const j of intent.restore.joins) {
      const current = state.listJoins[j.id];
      if (
        current?.suspendedBy !== intent.retirement ||
        !same(
          { ...current, suspendedBy: undefined },
          { ...j, suspendedBy: undefined },
        )
      )
        throw fail("Retained list contributions changed");
    }
  }
  const before = snapshotCells(state, cells),
    expected = cellWitness(state, cells, ports.presentation),
    styleInverses: TableFormatActive[] = [];
  retire(
    state,
    before.nodes.map((n) => n.id),
    action,
    write,
  );
  if (intent.kind === "clearCells") {
    for (const [i, id] of cells.entries()) {
      const block = `${action}:cell:${i}:paragraph` as BlockId,
        replica = `${action}:cell:${i}:text` as ReplicaId;
      if (state.nodes[block] || state.replicas[replica])
        throw fail("Clear placeholder identity reused");
      write("nodes")[block] = {
        id: block,
        type: "paragraph",
        live: true,
        text: replica,
      };
      write("replicas")[replica] = createReplica(replica, block, [], action);
      remember(`${replica}:empty`, block, 0);
      write("nodes")[id] = {
        ...storedCell(state, id),
        children: [block],
        clearOwner: action,
      };
    }
  } else if (intent.kind === "pasteCells") {
    const fragment = validateGridFragment(intent.fragment);
    styleInverses.push(
      ...pasteCellContent(
        state,
        fragment,
        cells,
        intent.range.table,
        action,
        { write, remember, fail },
        ports,
      ),
    );
  } else {
    for (const n of intent.restore.nodes) {
      write("nodes")[n.id] = { ...n };
      if (n.text)
        write("replicas")[n.text] = {
          ...storedCellReplica(state, n.text),
          retired: false,
        };
    }
    const ids = new Set(intent.restore.nodes.map((n) => n.id));
    for (const [id, cut] of Object.entries(state.boundaries))
      if (ids.has(cut.block)) {
        const next = { ...cut };
        delete next.retiredBy;
        write("boundaries")[id] = next;
      }
    for (const j of intent.restore.joins) write("listJoins")[j.id] = clone(j);
    for (const c of intent.restore.cells) {
      const next = { ...storedCell(state, c.id), children: c.children };
      if (c.owner === null) delete next.clearOwner;
      else next.clearOwner = c.owner;
      write("nodes")[c.id] = next;
    }
  }
  const inverse: RestoreClearedCells<P> = {
    kind: "restoreClearedCells",
    cells,
    expected:
      intent.kind !== "restoreClearedCells"
        ? cellWitness(state, cells, ports.presentation)
        : intent.restoreExpected,
    restore: before,
    restoreExpected: expected,
    retirement: action,
    // Only the paste's own resolution may advance without invalidating Undo.
    // Keep this paired with its witness as Undo/Redo swap visible forests.
    ...(intent.kind === "pasteCells" && ports.hasPendingCreatedBy(state, action)
      ? { completionOwner: action }
      : intent.kind === "restoreClearedCells"
        ? {
            ...(intent.restoreCompletionOwner
              ? { completionOwner: intent.restoreCompletionOwner }
              : {}),
            ...(intent.completionOwner
              ? { restoreCompletionOwner: intent.completionOwner }
              : {}),
          }
        : {}),
  };
  return styleInverses.length
    ? { kind: "batch", intents: [...styleInverses, inverse] }
    : inverse;
}
