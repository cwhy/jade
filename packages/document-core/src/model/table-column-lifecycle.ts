// SPDX-License-Identifier: MPL-2.0
import type { BlockId, ColumnId, ReplicaId } from "../types/text.js";
import type {
  TableState,
  Table,
  Row,
  ColumnMap,
  TableManifest,
  TableHost,
  ShapePort,
  ColumnIntent,
  ColumnActive,
} from "./table-state.js";
import {
  setTableContentActive,
  storedNode,
  storedRow,
  storedTable,
  retainedColumn,
  columnRegistry,
} from "./table-state.js";
import { createReplica } from "../text/pieces.js";
import { isImmutable } from "./immutable.js";
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
const clone = <T>(x: T): T => structuredClone(x);
// Columns are logical grid identities, not content-tree nodes. Each entry maps
// retained row identities to their cell identity; row.children is the live view.
export function columnView(state: Pick<TableState, "nodes">, table: Table) {
  if (table.columnOrder)
    return { order: table.columnOrder, columns: columnRegistry(table) };
  const rows = table.rowOrder || table.children,
    firstId = table.children[0],
    first = firstId === undefined ? undefined : state.nodes[firstId];
  if (!first || first.type !== "row" || !first.children.length)
    throw Error("Invalid table columns");
  const order = first.children.map(
      (_, i) => `${table.id}:column:seed:${i}` as ColumnId,
    ),
    columns: ColumnMap = {};
  for (const [i, id] of order.entries()) {
    const cells: Record<string, BlockId> = {};
    for (const rowId of rows) {
      const row = state.nodes[rowId];
      if (!row || row.type !== "row" || row.children.length !== order.length)
        throw Error("Retained row geometry differs");
      cells[rowId] = row.children[i]!; // Equal lengths checked above.
    }
    columns[id] = { id, active: true, cells };
  }
  return { order, columns };
}
export const columnIds = (action: string, row: BlockId) => {
  const key = `${action}:column-row:${row.length}:${row}`;
  return {
    cell: (key + ":cell") as BlockId,
    paragraph: (key + ":paragraph") as BlockId,
    text: (key + ":text") as ReplicaId,
  };
};
export const columnIdentity = (table: BlockId, action: string): ColumnId =>
  `${table}:column:operation:${action}` as ColumnId;
export function registerColumnRow(
  state: Pick<TableState, "nodes">,
  table: Table,
  row: BlockId,
  cells: readonly BlockId[],
) {
  if (!table.columnOrder) return null;
  const registry = columnRegistry(table);
  const active = table.columnOrder.filter(
    (id) => retainedColumn(registry, id).active,
  );
  if (active.length !== cells.length) throw Error("New row geometry differs");
  const columns = { ...registry };
  for (const [i, id] of active.entries())
    columns[id] = {
      ...retainedColumn(columns, id),
      cells: { ...retainedColumn(columns, id).cells, [row]: cells[i]! },
    };
  return columns;
}
export function checkRowColumns(
  state: Pick<TableState, "nodes">,
  table: Table,
  row: Row,
) {
  if (!table.columnOrder) return;
  const registry = columnRegistry(table);
  const expected = table.columnOrder
    .filter((id) => retainedColumn(registry, id).active)
    .map((id) => retainedColumn(registry, id).cells[row.id]);
  if (expected.some((id) => !id) || !same(row.children, expected))
    throw Error(
      "Column structure changed; restore its dependencies before row Undo/Redo",
    );
}
const checked = new WeakSet<object>();
export function validateTableColumns(state: Pick<TableState, "nodes">) {
  if (isImmutable(state.nodes) && checked.has(state.nodes)) return;
  for (const table of Object.values(state.nodes)) {
    if (!table.live || table.type !== "table") continue;
    if (!table.columnOrder) {
      if (table.columns) throw Error("Column registry has no order");
      continue;
    }
    const { order, columns } = columnView(state, table),
      rows = new Set<string>(table.rowOrder || table.children),
      seen = new Set<BlockId>();
    if (
      !Array.isArray(order) ||
      !order.length ||
      new Set(order).size !== order.length ||
      !columns ||
      Object.keys(columns).length !== order.length
    )
      throw Error("Invalid retained column order");
    if (!order.some((id) => columns[id]?.active))
      throw Error("Table has no active column");
    for (const id of order) {
      const c = columns[id];
      if (
        !c ||
        c.id !== id ||
        typeof c.active !== "boolean" ||
        !c.cells ||
        (!c.active && !c.retiredBy) ||
        (c.structureDeletedBy &&
          (c.active || c.retiredBy !== c.structureDeletedBy))
      )
        throw Error("Invalid retained column");
      for (const [row, cell] of Object.entries(c.cells)) {
        if (
          !rows.has(row) ||
          state.nodes[cell]?.type !== "cell" ||
          seen.has(cell)
        )
          throw Error("Invalid column cell ownership");
        seen.add(cell);
        if (c.active && state.nodes[row]?.live && !state.nodes[cell]?.live)
          throw Error("Active column has retired cell");
        if (!c.active && state.nodes[row]?.live && state.nodes[cell]?.live)
          throw Error("Retired column has live cell");
      }
    }
    for (const id of table.children)
      checkRowColumns(state, table, storedRow(state, id));
  }
  if (isImmutable(state.nodes)) checked.add(state.nodes);
}
export function executeTableColumn(
  state: TableState,
  intent: ColumnIntent,
  action: string,
  { write, remember, fail }: TableHost,
  { shape, logicalShape }: ShapePort,
): ColumnActive {
  const table = state.nodes[intent.table];
  if (!table?.live || table.type !== "table")
    throw fail("Column table is unavailable");
  const current = columnView(state, table),
    columns = { ...current.columns },
    order = [...current.order];
  const project = () => {
    const active = order.filter((id) => retainedColumn(columns, id).active);
    for (const row of table.children) {
      const cells = active.map((id) => {
        const cell = retainedColumn(columns, id).cells[row];
        if (!cell || !state.nodes[cell]?.live)
          throw fail("Column row dependencies changed");
        return cell;
      });
      write("nodes")[row] = { ...storedRow(state, row), children: cells };
    }
    write("nodes")[table.id] = {
      ...storedTable(state, table.id),
      columnOrder: order,
      columns,
    };
  };
  if (intent.kind === "tableInsertColumn") {
    const template = columns[intent.template];
    if (
      !template?.active ||
      !(intent.before === null || columns[intent.before]?.active)
    )
      throw fail("Column insertion boundary changed");
    const id = columnIdentity(table.id, action);
    if (columns[id]) throw fail("Column identity reused");
    const rows = [...table.children],
      cells: Record<string, BlockId> = {},
      manifest: TableManifest[] = [],
      texts: ReplicaId[] = [];
    for (const row of rows) {
      const cell = template.cells[row];
      const source = cell === undefined ? undefined : state.nodes[cell];
      if (
        !source?.live ||
        source.type !== "cell" ||
        (source.colspan ?? 1) !== 1 ||
        (source.rowspan ?? 1) !== 1
      )
        throw fail("Column insertion requires a regular grid");
      const width = source.colwidth ?? [200];
      if (
        !Array.isArray(width) ||
        width.length !== 1 ||
        !Number.isFinite(width[0]) ||
        width[0] <= 0
      )
        throw fail("Invalid column width");
      const ids = columnIds(action, row);
      if (
        state.nodes[ids.cell] ||
        state.nodes[ids.paragraph] ||
        state.replicas[ids.text] ||
        state.boundaries[ids.text + ":empty"]
      )
        throw fail("Column identity reused");
      write("nodes")[ids.cell] = {
        id: ids.cell,
        type: "cell",
        live: true,
        children: [ids.paragraph],
        colwidth: clone(width),
      };
      write("nodes")[ids.paragraph] = {
        id: ids.paragraph,
        type: "paragraph",
        live: true,
        text: ids.text,
      };
      write("replicas")[ids.text] = createReplica(
        ids.text,
        ids.paragraph,
        [],
        action,
      );
      remember(ids.text + ":empty", ids.paragraph, 0);
      cells[row] = ids.cell;
      manifest.push(
        clone(shape(storedNode(state, ids.cell))),
        clone(shape(storedNode(state, ids.paragraph))),
      );
      texts.push(ids.text);
    }
    columns[id] = { id, active: true, cells, owner: action, lifecycle: action };
    order.splice(
      intent.before === null ? order.length : order.indexOf(intent.before),
      0,
      id,
    );
    project();
    return {
      kind: "tableColumnActive",
      table: table.id,
      column: id,
      active: false,
      expected: action,
      orderOwner: table.columnOrderOwner ?? null,
      rows,
      manifest,
      texts,
    };
  }
  if (intent.kind !== "tableColumnActive")
    throw fail("Unknown column lifecycle");
  if ((table.columnOrderOwner ?? null) !== (intent.orderOwner ?? null))
    throw fail("Column order changed; Undo cannot remove a moved column");
  const column = columns[intent.column];
  if (
    !column ||
    column.lifecycle !== intent.expected ||
    column.active === intent.active
  )
    throw fail("Column lifecycle changed");
  if (!same([...table.children].sort(), [...intent.rows].sort()))
    throw fail("Column has row dependencies; restore them before Undo/Redo");
  for (const original of intent.manifest) {
    const n = state.nodes[original.id];
    if (
      !n ||
      n.live !== !intent.active ||
      !same(logicalShape(n), logicalShape(original))
    )
      throw fail("Column has structural dependencies; Undo cannot remove them");
  }
  const texts = intent.manifest
    .filter((n) => n.text)
    .map((n) => {
      const text = storedNode(state, n.id).text;
      if (!text) throw fail("Column text identity changed");
      return text;
    });
  for (const id of texts) {
    const r = state.replicas[id];
    if (!r || r.length !== 0 || r.retired !== intent.active)
      throw fail("Column has content; Undo cannot remove it");
  }
  setTableContentActive(
    state,
    intent.manifest,
    texts,
    intent.active,
    action,
    write,
  );
  const next = { ...column, active: intent.active, lifecycle: action };
  if (intent.active) delete next.retiredBy;
  else next.retiredBy = action;
  columns[column.id] = next;
  project();
  return { ...intent, texts, active: !intent.active, expected: action };
}
