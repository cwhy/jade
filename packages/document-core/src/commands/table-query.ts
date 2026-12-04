// SPDX-License-Identifier: MPL-2.0
import { resolveRange, ReviewRequired } from "../selection/text-query.js";
import { resolveCellRange } from "../selection/grid-query.js";
import type {
  DocumentTopology,
  DocumentTopologyNode,
  DocumentReadView,
} from "../types/document.js";
import type { BlockId } from "../types/text.js";
import type { TextSelection } from "../types/selection.js";
import type { TableEditSelection } from "../types/table-commands.js";
export type TableState = DocumentTopology & { readonly epoch: number };
export interface TableTarget {
  readonly table: Extract<DocumentTopologyNode, { type: "table" }>;
  readonly row: Extract<DocumentTopologyNode, { type: "row" }>;
  readonly cell: Extract<DocumentTopologyNode, { type: "cell" }>;
}
export interface TableContext extends TableTarget {
  readonly cells: readonly BlockId[];
}
export function tableContext(
  state: TableState,
  structure: DocumentReadView,
  range: TextSelection,
): TableContext {
  const cellOf = (block: BlockId) => {
    for (
      let n: DocumentTopologyNode | undefined = state.nodes[block];
      n;
      n = structure.parent(n.id)
    )
      if (n.type === "cell") return n;
  };
  const { anchor, focus } = resolveRange(structure, state.epoch, range),
    cell = cellOf(focus.block);
  if (!cell || cellOf(anchor.block)?.id !== cell.id)
    throw new ReviewRequired("Select text within one cell before navigating");
  const row = structure.parent(cell.id),
    table = row && structure.parent(row.id);
  if (row?.type !== "row" || table?.type !== "table")
    throw new ReviewRequired("Invalid table destination");
  const cells = table.children.flatMap((id) => {
    const r = state.nodes[id];
    if (
      !r?.live ||
      r.type !== "row" ||
      !Array.isArray(r.children) ||
      r.children.length !== row.children.length
    )
      throw new ReviewRequired("Cell navigation requires a regular grid");
    return r.children.map((id) => {
      const c = state.nodes[id];
      if (
        !c?.live ||
        c.type !== "cell" ||
        (c.colspan ?? 1) !== 1 ||
        (c.rowspan ?? 1) !== 1
      )
        throw new ReviewRequired("Cell navigation requires a regular grid");
      return id;
    });
  });
  return { cell, row, table, cells };
}

// Row and column insertion share exactly the same text/rectangle target rules.
export function insertionContext(
  state: TableState,
  view: DocumentReadView,
  range: TableEditSelection,
): TableTarget {
  if (range.kind !== "cells") return tableContext(state, view, range);
  const selected = resolveCellRange(state, view, range);
  const table = state.nodes[selected.table],
    cell = state.nodes[selected.focus];
  const rowId = selected.rows.find((id) =>
    state.nodes[id]?.children?.includes(selected.focus),
  );
  const row = rowId && state.nodes[rowId];
  if (
    table?.type !== "table" ||
    !row ||
    row.type !== "row" ||
    cell?.type !== "cell"
  )
    throw new ReviewRequired("Invalid table destination");
  return { table, row, cell };
}
