// SPDX-License-Identifier: MPL-2.0
import type { BlockId, ReplicaId } from "../types/text.js";
import type {
  TableState,
  TableNode,
  Table,
  TableHost,
  ShapePort,
  RowIntent,
  RowActive,
} from "./table-state.js";
import {
  setTableContentActive,
  storedNode,
  columnRegistry,
  retainedColumn,
} from "./table-state.js";
import { registerColumnRow, checkRowColumns } from "./table-column-lifecycle.js";
import { createReplica } from "../text/pieces.js";
import { isImmutable } from "./immutable.js";

const clone = <T>(value: T): T => structuredClone(value);
export const rowIds = (action: string, count: number) => ({
  row: `${action}:row` as BlockId,
  cells: Array.from(
    { length: count },
    (_, i) => `${action}:cell:${i}` as BlockId,
  ),
  paragraphs: Array.from(
    { length: count },
    (_, i) => `${action}:paragraph:${i}` as BlockId,
  ),
  texts: Array.from(
    { length: count },
    (_, i) => `${action}:text:${i}` as ReplicaId,
  ),
});

// rowOrder retains retired identities; children is its live projection. Redo
// restores a row in place even when other inserted rows were also undone.
const checked = new WeakSet<object>();
export function validateTableRows(state: Pick<TableState, "nodes">) {
  if (isImmutable(state.nodes) && checked.has(state.nodes)) return;
  for (const table of Object.values(state.nodes)) {
    if (!table.live || table.type !== "table" || !table.rowOrder) continue;
    if (
      !Array.isArray(table.rowOrder) ||
      new Set(table.rowOrder).size !== table.rowOrder.length
    )
      throw Error("Invalid retained row order");
    for (const id of table.rowOrder) {
      const row = state.nodes[id];
      if (
        !row ||
        row.type !== "row" ||
        (!row.live && (!row.retiredBy || row.rowOwnerTable !== table.id))
      )
        throw Error("Invalid retained row identity");
    }
    if (
      JSON.stringify(table.children) !==
      JSON.stringify(table.rowOrder.filter((id) => storedNode(state, id).live))
    )
      throw Error("Row order projection mismatch");
  }
  if (isImmutable(state.nodes)) checked.add(state.nodes);
}

export function executeTableRow(
  state: TableState,
  intent: RowIntent,
  action: string,
  { write, remember, fail }: TableHost,
  shape: ShapePort["shape"],
): RowActive {
  const need = <K extends TableNode["type"]>(
    id: BlockId,
    type: K,
  ): Extract<TableNode, { type: K }> => {
    const n = state.nodes[id];
    if (!n?.live || n.type !== type)
      throw fail("Table insertion target changed");
    return n as Extract<TableNode, { type: K }>;
  };
  const setTable = (patch: Partial<Table>) => {
    write("nodes")[table.id] = { ...need(table.id, "table"), ...patch };
  };
  const table = need(intent.table, "table");
  const project = (order: readonly BlockId[]) =>
    setTable({
      rowOrder: order,
      children: order.filter((id) => storedNode(state, id).live),
    });
  if (intent.kind === "tableInsertRow") {
    const template = need(intent.template, "row");
    if (!table.children.includes(template.id))
      throw fail("Row insertion template changed");
    const positions = intent.columns.map((id) => template.children.indexOf(id));
    if (
      positions.some((at, i) => at < 0 || (i > 0 && at <= positions[i - 1]!)) ||
      (!table.columnOrder &&
        JSON.stringify(template.children) !== JSON.stringify(intent.columns))
    )
      throw fail("Table columns changed; review row insertion");
    const widths = template.children.map((id) => {
      const cell = need(id, "cell");
      if ((cell.colspan ?? 1) !== 1 || (cell.rowspan ?? 1) !== 1)
        throw fail("Row insertion requires a regular grid");
      if (
        cell.colwidth !== undefined &&
        (!Array.isArray(cell.colwidth) ||
          cell.colwidth.length !== 1 ||
          !Number.isFinite(cell.colwidth[0]) ||
          cell.colwidth[0] <= 0)
      )
        throw fail("Invalid column width");
      return cell.colwidth && clone(cell.colwidth);
    });
    if (intent.before !== null && !table.children.includes(intent.before))
      throw fail("Row insertion boundary changed");
    const ids = rowIds(action, widths.length);
    // Keep IDs predicted by the author for known columns. A concurrently added
    // column gets row-owned IDs derived from its stable column ID, not a shifted
    // ordinal, so the author's intended caret still addresses the same column.
    for (const [i, cell] of template.children.entries()) {
      const seen = intent.columns.indexOf(cell);
      if (seen >= 0) {
        ids.cells[i] = `${action}:cell:${seen}` as BlockId;
        ids.paragraphs[i] = `${action}:paragraph:${seen}` as BlockId;
        ids.texts[i] = `${action}:text:${seen}` as ReplicaId;
      } else {
        const registry = columnRegistry(table);
        const column = table.columnOrder?.find(
          (id) =>
            retainedColumn(registry, id).active &&
            retainedColumn(registry, id).cells[template.id] === cell,
        );
        if (!column) throw fail("Unknown concurrent column");
        const key = `${action}:additional-column:${column.length}:${column}`;
        ids.cells[i] = (key + ":cell") as BlockId;
        ids.paragraphs[i] = (key + ":paragraph") as BlockId;
        ids.texts[i] = (key + ":text") as ReplicaId;
      }
    }
    const all = [ids.row, ...ids.cells, ...ids.paragraphs];
    if (
      all.some((id) => Object.hasOwn(state.nodes, id)) ||
      ids.texts.some(
        (id) =>
          Object.hasOwn(state.replicas, id) ||
          Object.hasOwn(state.boundaries, `${id}:empty`),
      )
    )
      throw fail("Row identity reused");
    write("nodes")[ids.row] = {
      id: ids.row,
      type: "row",
      live: true,
      children: ids.cells,
      rowOwnerTable: table.id,
      rowLifecycle: action,
    };
    // These parallel ID arrays were allocated together for every template cell.
    for (let i = 0; i < widths.length; i++) {
      const cellId = ids.cells[i]!,
        paragraphId = ids.paragraphs[i]!,
        textId = ids.texts[i]!;
      write("nodes")[cellId] = {
        id: cellId,
        type: "cell",
        live: true,
        children: [paragraphId],
        ...(widths[i] ? { colwidth: widths[i]! } : {}),
      };
      write("nodes")[paragraphId] = {
        id: paragraphId,
        type: "paragraph",
        live: true,
        text: textId,
      };
      write("replicas")[textId] = createReplica(
        textId,
        paragraphId,
        [],
        action,
      );
      remember(`${textId}:empty`, paragraphId, 0);
    }
    const order = [...(table.rowOrder || table.children)];
    order.splice(
      intent.before === null ? order.length : order.indexOf(intent.before),
      0,
      ids.row,
    );
    project(order);
    const columns = registerColumnRow(state, table, ids.row, ids.cells);
    if (columns) setTable({ columns });
    return {
      kind: "tableRowActive",
      table: table.id,
      row: ids.row,
      active: false,
      expected: action,
      orderOwner: table.rowOrderOwner ?? null,
      manifest: all.map((id) => clone(shape(storedNode(state, id)))),
      texts: ids.texts,
    };
  }
  if (intent.kind !== "tableRowActive")
    throw fail("Unknown row lifecycle operation");
  const row = state.nodes[intent.row];
  if (
    !row ||
    row.type !== "row" ||
    row.rowLifecycle !== intent.expected ||
    row.live === intent.active ||
    !table.rowOrder?.includes(row.id)
  )
    throw fail("Row lifecycle changed; review Undo");
  if ((table.rowOrderOwner ?? null) !== (intent.orderOwner ?? null))
    throw fail("Row order changed; Undo cannot remove a moved row");
  checkRowColumns(state, table, row);
  // Conditional removal: no whole-document rollback, no removal of live text
  // or changed structure. A failed check leaves the entire operation unchanged.
  for (const original of intent.manifest) {
    const current = state.nodes[original.id];
    if (
      !current ||
      current.live !== !intent.active ||
      JSON.stringify(shape(current)) !== JSON.stringify(original)
    )
      throw fail("Row has structural dependencies; Undo cannot remove them");
  }
  for (const id of intent.texts) {
    const replica = state.replicas[id];
    if (!replica || replica.length !== 0 || replica.retired !== intent.active)
      throw fail("Row has content; Undo cannot remove it");
  }
  setTableContentActive(
    state,
    intent.manifest,
    intent.texts,
    intent.active,
    action,
    write,
  );
  const updated = state.nodes[row.id];
  if (!updated || updated.type !== "row") throw fail("Row identity changed");
  write("nodes")[row.id] = { ...updated, rowLifecycle: action };
  project(table.rowOrder);
  return { ...intent, active: !intent.active, expected: action };
}
