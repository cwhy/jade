// SPDX-License-Identifier: MPL-2.0
import type { BlockId, ReplicaId } from "../types/text.js";
import type { CellNode } from "./cell-state.js";
import type { Table } from "./table-state.js";
import type {
  TableDeleteCommand,
  TableDeletionScope,
} from "../types/table-deletion.js";
import type {
  DeletionState,
  DeletionHost,
  DeletionRecord,
  WholeDeletion,
  RetiredReplacement,
  ReplacementParagraph,
  TableDeletionActive,
  DeletedCellAttributes,
} from "./table-deletion-state.js";
import type { TableDeletionReadPort } from "./table-deletion-query.js";
import { deletionPlan } from "./table-deletion-query.js";
import { columnView } from "./table-column-lifecycle.js";
import {
  storedTable,
  storedRow,
  retainedColumn,
  columnRegistry,
} from "./table-state.js";
import { storedCell, storedCellNode, storedCellReplica } from "./cell-state.js";
import { liveForestIds } from "./live-forest.js";
import { createReplica } from "../text/pieces.js";
const clone = <T>(value: T): T => structuredClone(value);
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
const activeColumns = (state: DeletionState, table: Table) => {
  const view = columnView(state, table);
  return view.order.filter((id) => retainedColumn(view.columns, id).active);
};
const cellAttributes = (
  state: DeletionState,
  cells: readonly BlockId[],
): DeletedCellAttributes[] =>
  cells.map((id) => {
    const { children, clearOwner, ...node } = storedCell(state, id);
    return node;
  });
type Container = CellNode & { readonly children: readonly BlockId[] };
function parent(state: DeletionState, id: BlockId): Container | undefined {
  return Object.values(state.nodes).find(
    (node): node is Container => node.live && !!node.children?.includes(id),
  );
}
function container(state: DeletionState, id: BlockId): Container {
  const node = storedCellNode(state, id);
  if (!node.children) throw Error("Table parent changed");
  return node;
}
export function executeTableDelete<S extends DeletionState, W>(
  state: S,
  intent: TableDeleteCommand<W> | TableDeletionActive<W>,
  action: string,
  { write, remember, fail }: DeletionHost,
  port: TableDeletionReadPort<S, W>,
): TableDeletionActive<W> {
  function getTable(id: BlockId): Table {
    const node = state.nodes[id];
    if (!node?.live || node.type !== "table")
      throw fail("Deletion table is unavailable");
    return node;
  }
  function initialize(table: Table): void {
    const view = columnView(state, table);
    write("nodes")[table.id] = {
      ...table,
      rowOrder: [...(table.rowOrder || table.children)],
      columnOrder: [...view.order],
      columns: clone(view.columns),
    };
  }
  function snapshot(
    table: Table,
    scope: TableDeletionScope,
  ): DeletionRecord<W> {
    const grid = port.grid(state, table.id),
      view = columnView(state, table);
    const roots = scope.whole
      ? [table.id]
      : scope.axis === "rows"
        ? scope.targets
        : grid.rows.flatMap((row) =>
            scope.targets.map((id) => {
              const cell = retainedColumn(view.columns, id).cells[row];
              if (!cell) throw fail("Deletion target is unavailable");
              return cell;
            }),
          );
    const cells = scope.whole
      ? grid.cells.flat()
      : scope.axis === "rows"
        ? scope.targets.flatMap((id) => storedRow(state, id).children)
        : roots;
    const nodes = liveForestIds(
        state,
        roots,
        "Deletion target is unavailable",
      ).map((id) => clone(storedCellNode(state, id))),
      ids = new Set(nodes.map((node) => node.id));
    const parentId = parent(state, table.id)?.id;
    if (!parentId) throw fail("Table parent changed");
    // Project only scope fields: callers may pass a full plan or an older snapshot.
    const fields: TableDeletionScope =
      scope.axis === "table"
        ? { axis: scope.axis, targets: scope.targets, whole: true }
        : scope.axis === "rows"
          ? { axis: scope.axis, targets: scope.targets, whole: scope.whole }
          : { axis: scope.axis, targets: scope.targets, whole: scope.whole };
    const base = {
      table: table.id,
      ...fields,
      cells,
      nodes,
      rows: [...grid.rows],
      columns: activeColumns(state, table),
      grid: grid.cells.map((row) => [...row]),
      parent: parentId,
      witness: port.witness(state, cells),
      attributes: cellAttributes(state, cells),
      joins: Object.values(state.listJoins)
        .filter((join) => ids.has(join.right))
        .map(clone),
      texts: nodes.flatMap((node) =>
        node.text ? [clone(storedCellReplica(state, node.text))] : [],
      ),
    };
    return base.whole ? { ...base, whole: true } : { ...base, whole: false };
  }
  function checkShape(record: DeletionRecord<W>): Table {
    const table = getTable(record.table),
      grid = port.grid(state, table.id),
      columns = activeColumns(state, table);
    if (record.whole) {
      if (
        parent(state, table.id)?.id !== record.parent ||
        !same(grid.rows, record.rows) ||
        !same(grid.cells, record.grid)
      )
        throw fail("Table changed; Redo cannot delete new structure");
    } else if (record.axis === "rows") {
      if (
        !record.targets.every((id) => grid.rows.includes(id)) ||
        !same(columns, record.columns) ||
        !same(
          record.targets.flatMap((id) => storedRow(state, id).children),
          record.cells,
        )
      )
        throw fail("Row dependencies changed; restore them before Undo/Redo");
    } else if (
      !record.targets.every((id) => columns.includes(id)) ||
      !same(grid.rows, record.rows) ||
      !same(
        grid.rows.flatMap((row) =>
          record.targets.map(
            (id) => retainedColumn(columnRegistry(table), id).cells[row],
          ),
        ),
        record.cells,
      )
    )
      throw fail("Column dependencies changed; restore them before Undo/Redo");
    if (
      !same(port.witness(state, record.cells), record.witness) ||
      !same(cellAttributes(state, record.cells), record.attributes)
    )
      throw fail(
        "Deleted scope has new content or attributes; Redo cannot remove it",
      );
    return table;
  }
  function retire(record: DeletionRecord<W>): void {
    for (const original of record.nodes) {
      const node = {
        ...storedCellNode(state, original.id),
        live: false,
        retiredBy: action,
        structureDeletedBy: action,
      };
      if (node.type === "row" && !record.whole)
        node.rowOwnerTable = record.table;
      write("nodes")[node.id] = node;
      if (node.text)
        write("replicas")[node.text] = {
          ...storedCellReplica(state, node.text),
          retired: true,
        };
    }
    const ids = new Set(record.nodes.map((node) => node.id));
    for (const [id, boundary] of Object.entries(state.boundaries))
      if (ids.has(boundary.block))
        write("boundaries")[id] = { ...boundary, retiredBy: action };
    for (const join of record.joins) {
      const current = state.listJoins[join.id];
      if (!current) throw fail("Retained list contributions changed");
      write("listJoins")[join.id] = { ...current, suspendedBy: action };
    }
  }
  function replaceWithParagraph(
    record: WholeDeletion<W>,
    previous: RetiredReplacement | null,
  ): ReplacementParagraph {
    const id = previous?.id || (`${action}:table-replacement` as BlockId),
      textId = previous ? state.nodes[id]?.text : (`${id}:text` as ReplicaId),
      p = state.nodes[record.parent];
    if (!p?.live || !p.children?.includes(record.table))
      throw fail("Table parent changed");
    if (!textId) throw fail("Replacement paragraph lifecycle changed");
    if (previous) {
      const node = state.nodes[id],
        replica = state.replicas[textId];
      if (
        !node ||
        node.live ||
        node.structureDeletedBy !== previous.retirement ||
        !replica?.retired ||
        replica.length
      )
        throw fail("Replacement paragraph lifecycle changed");
      const next = { ...node, live: true };
      delete next.retiredBy;
      delete next.structureDeletedBy;
      write("nodes")[id] = next;
      write("replicas")[textId] = { ...replica, retired: false };
      for (const [bid, boundary] of Object.entries(state.boundaries))
        if (boundary.block === id) {
          const next = { ...boundary };
          delete next.retiredBy;
          write("boundaries")[bid] = next;
        }
    } else {
      if (state.nodes[id] || state.replicas[textId])
        throw fail("Replacement identity reused");
      write("nodes")[id] = { id, type: "paragraph", live: true, text: textId };
      write("replicas")[textId] = createReplica(textId, id, [], action);
      remember(textId + ":empty", id, 0);
    }
    write("nodes")[p.id] = {
      ...p,
      children: p.children.map((child) =>
        child === record.table ? id : child,
      ),
    };
    return { id };
  }
  function remove(
    record: DeletionRecord<W>,
    previous: RetiredReplacement | null = null,
  ): TableDeletionActive<W> {
    retire(record);
    if (record.whole)
      return {
        kind: "tableDeletionActive",
        active: false,
        expected: action,
        record,
        placeholder: replaceWithParagraph(record, previous),
      };
    const table = storedTable(state, record.table);
    if (record.axis === "rows")
      write("nodes")[table.id] = {
        ...table,
        children: table.children.filter((id) => !record.targets.includes(id)),
      };
    else {
      const columns = { ...columnRegistry(table) };
      for (const id of record.targets)
        columns[id] = {
          ...retainedColumn(columns, id),
          active: false,
          retiredBy: action,
          structureDeletedBy: action,
        };
      // Registry presence guarantees its paired retained order.
      if (!table.columnOrder) throw fail("Missing retained column registry");
      write("nodes")[table.id] = {
        ...table,
        columns,
        columnOrder: table.columnOrder,
      };
      for (const id of table.children) {
        const row = storedRow(state, id);
        write("nodes")[id] = {
          ...row,
          children: row.children.filter((cell) => !record.cells.includes(cell)),
        };
      }
    }
    return {
      kind: "tableDeletionActive",
      active: false,
      expected: action,
      record,
      placeholder: null,
    };
  }
  if (intent.kind === "tableDelete") {
    const plan = deletionPlan(state, intent.selection, intent.axis, port),
      table = getTable(plan.range.table);
    if (!plan.whole) initialize(table);
    return remove(snapshot(storedTable(state, table.id), plan));
  }
  if (intent.kind !== "tableDeletionActive")
    throw fail("Unknown structure lifecycle");
  const old = intent.record;
  if (intent.active)
    return remove(snapshot(checkShape(old), old), intent.placeholder);
  for (const original of old.nodes) {
    const expected = {
      ...original,
      live: false,
      retiredBy: intent.expected,
      structureDeletedBy: intent.expected,
    };
    if (expected.type === "row" && !old.whole)
      expected.rowOwnerTable = old.table;
    if (!same(state.nodes[original.id], expected))
      throw fail("Retained deletion lifecycle changed");
  }
  for (const replica of old.texts)
    if (!same(state.replicas[replica.id], { ...replica, retired: true }))
      throw fail("Retained deleted text changed");
  for (const join of old.joins)
    if (
      !same(state.listJoins[join.id], { ...join, suspendedBy: intent.expected })
    )
      throw fail("Retained list contributions changed");
  const placeholder = intent.placeholder;
  if (old.whole) {
    const node = placeholder && state.nodes[placeholder.id],
      p = state.nodes[old.parent],
      replica = node?.text && state.replicas[node.text];
    if (
      !p?.live ||
      !node ||
      !p.children?.includes(node.id) ||
      !node.live ||
      node.type !== "paragraph" ||
      !replica ||
      replica.retired ||
      replica.length
    )
      throw fail(
        "Replacement paragraph has content or dependencies; Undo cannot remove it",
      );
  } else {
    const table = getTable(old.table),
      columns = activeColumns(state, table);
    if (old.axis === "rows") {
      if (
        !same(columns, old.columns) ||
        !old.targets.every((id) => table.rowOrder?.includes(id))
      )
        throw fail("Column dependencies changed; restore them before row Undo");
    } else if (
      !same(table.children, old.rows) ||
      !old.targets.every(
        (id) =>
          table.columns?.[id]?.structureDeletedBy === intent.expected &&
          !table.columns[id]?.active,
      )
    )
      throw fail(
        "Row or column dependencies changed; restore them before column Undo",
      );
  }
  for (const node of old.nodes) write("nodes")[node.id] = clone(node);
  for (const replica of old.texts)
    write("replicas")[replica.id] = clone(replica);
  const restored = new Set(old.nodes.map((node) => node.id));
  for (const [id, boundary] of Object.entries(state.boundaries))
    if (restored.has(boundary.block)) {
      const next = { ...boundary };
      delete next.retiredBy;
      write("boundaries")[id] = next;
    }
  for (const join of old.joins) write("listJoins")[join.id] = clone(join);
  if (old.whole) {
    if (!placeholder) throw fail("Replacement paragraph lifecycle changed");
    const node = storedCellNode(state, placeholder.id),
      p = container(state, old.parent);
    if (!node.text) throw fail("Replacement paragraph lifecycle changed");
    write("nodes")[node.id] = {
      ...node,
      live: false,
      retiredBy: action,
      structureDeletedBy: action,
    };
    write("replicas")[node.text] = {
      ...storedCellReplica(state, node.text),
      retired: true,
    };
    for (const [id, boundary] of Object.entries(state.boundaries))
      if (boundary.block === node.id)
        write("boundaries")[id] = { ...boundary, retiredBy: action };
    write("nodes")[p.id] = {
      ...p,
      children: p.children.map((id) => (id === node.id ? old.table : id)),
    };
    return {
      kind: "tableDeletionActive",
      active: true,
      expected: action,
      record: old,
      placeholder: { id: node.id, retirement: action },
    };
  }
  const table = storedTable(state, old.table);
  if (old.axis === "rows") {
    if (!table.rowOrder)
      throw fail("Row dependencies changed; restore them before Undo/Redo");
    write("nodes")[table.id] = {
      ...table,
      children: table.rowOrder.filter((id) => storedCellNode(state, id).live),
    };
  } else {
    const columns = { ...columnRegistry(table) };
    for (const id of old.targets) {
      const column = { ...retainedColumn(columns, id), active: true };
      delete column.retiredBy;
      delete column.structureDeletedBy;
      columns[id] = column;
    }
    if (!table.columnOrder) throw fail("Missing retained column registry");
    write("nodes")[table.id] = {
      ...table,
      columns,
      columnOrder: table.columnOrder,
    };
    for (const id of table.children) {
      const row = storedRow(state, id);
      write("nodes")[id] = {
        ...row,
        children: table.columnOrder
          .filter((id) => retainedColumn(columns, id).active)
          .map((column) => {
            const cell = retainedColumn(columns, column).cells[id];
            if (!cell) throw fail("Missing retained column cell");
            return cell;
          }),
      };
    }
  }
  return {
    kind: "tableDeletionActive",
    active: true,
    expected: action,
    record: old,
    placeholder: null,
  };
}
