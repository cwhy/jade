// SPDX-License-Identifier: MPL-2.0
import { formatEntries } from "../text/format-store.js";
import type { BlockId, Piece, RunId } from "../types/text.js";
import type { FormatCell } from "../types/formatting.js";
import type {
  CellState,
  CellPorts,
  CellWitness,
  ForestWitness,
  CellSnapshot,
} from "./cell-state.js";
import { storedCell, storedCellNode, storedCellReplica } from "./cell-state.js";
const clone = <T>(value: T): T => structuredClone(value);
export function cellForest(
  state: CellState,
  cells: readonly BlockId[],
): BlockId[] {
  const ids: BlockId[] = [];
  const seen = new Set<BlockId>();
  function walk(id: BlockId) {
    const n = state.nodes[id];
    if (!n?.live || seen.has(id)) throw Error("Cell content is unavailable");
    seen.add(id);
    ids.push(id);
    for (const c of n.children || []) walk(c);
  }
  for (const id of cells) {
    const c = state.nodes[id];
    if (!c?.live || c.type !== "cell")
      throw Error("Cell target is unavailable");
    for (const child of c.children) walk(child);
  }
  return ids;
}
export const witnessCharacterAddress = (id: string) => {
  const at = id.lastIndexOf(":");
  return { run: id.slice(0, at) as RunId, offset: Number(id.slice(at + 1)) };
};
function inPieces(pieces: readonly Piece[], id: string) {
  const { run, offset } = witnessCharacterAddress(id);
  return pieces.some(
    (p) => p.run === run && offset >= p.from && offset < p.from + p.length,
  );
}
// Backing runs are immutable: piece identities capture text and intrinsic marks
// without serializing all characters. Explicit formatting contributions are
// included separately. Numeric replica generations and projection placement
// tokens are not user content and may change during an own split/join Undo.
export function cellWitness<S extends CellState, P>(
  state: S,
  cells: readonly BlockId[],
  presentationOf: CellPorts<S, P>["presentation"],
): CellWitness<P> {
  const content = forestContentWitness(state, cellForest(state, cells));
  const presentation = presentationOf(state, cells);
  return {
    version: 2,
    ...(presentation ? { presentation } : {}),
    cells: cells.map((id) => ({
      id,
      children: storedCell(state, id).children,
      owner: storedCell(state, id).clearOwner ?? null,
    })),
    ...content,
  };
}
// Shared compact content witness for destructive structural commands.
export function forestContentWitness(
  state: CellState,
  ids: readonly BlockId[],
): ForestWitness {
  const pieces: Piece[] = [];
  const nodes = ids.map((id) => {
    const { live, text, placement, ...node } = storedCellNode(state, id);
    if (text) {
      const ps = storedCellReplica(state, text).pieces;
      pieces.push(...ps);
      return { ...node, pieces: ps };
    }
    return node;
  });
  // Store each exact formatting ledger once and encode its target identities as
  // contiguous source-run spans. This is lossless (including inactive history),
  // avoids hash collisions, and does not repeat a ledger for every character.
  const values: FormatCell[] = [],
    indices = new Map<string, number>(),
    runs: { run: RunId; from: number; length: number; format: number }[] = [];
  const entries = Array.from(formatEntries(state.formats))
    .filter(([id]) => inPieces(pieces, id))
    .map(([id, value]) => ({ ...witnessCharacterAddress(id), value }))
    .sort((a, b) =>
      a.run === b.run ? a.offset - b.offset : a.run < b.run ? -1 : 1,
    );
  for (const { run, offset, value } of entries) {
    const key = JSON.stringify(value);
    let format = indices.get(key);
    if (format === undefined) {
      format = values.length;
      indices.set(key, format);
      values.push(value);
    }
    const last = runs.at(-1);
    if (
      last?.run === run &&
      last.from + last.length === offset &&
      last.format === format
    )
      last.length++;
    else runs.push({ run, from: offset, length: 1, format });
  }
  return { nodes, formats: { values, runs } };
}
export function cellsAlreadyEmpty(
  state: CellState,
  cells: readonly BlockId[],
): boolean {
  return cells.every((id) => {
    const c = state.nodes[id],
      n =
        c?.type === "cell" && c.children.length === 1
          ? state.nodes[c.children[0]!]
          : undefined;
    return (
      n?.type === "paragraph" &&
      (n.text ? state.replicas[n.text]?.length : undefined) === 0
    );
  });
}
export function snapshotCells(
  state: CellState,
  cells: readonly BlockId[],
): CellSnapshot {
  const ids = cellForest(state, cells),
    set = new Set(ids);
  return {
    cells: cells.map((id) => ({
      id,
      children: [...storedCell(state, id).children],
      owner: storedCell(state, id).clearOwner ?? null,
    })),
    nodes: ids.map((id) => clone(storedCellNode(state, id))),
    joins: Object.values(state.listJoins)
      .filter((j) => set.has(j.right))
      .map(clone),
  };
}
