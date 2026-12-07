// SPDX-License-Identifier: MPL-2.0
import type { BlockId, ColumnId } from "../types/text.js";
import type {
  TableAxis,
  TableSlot,
  TableOrderWitness,
  TableMoveCommand,
  TableOrderIntent,
  RestoreTableOrder,
  MoveOrder,
  RestoreOrder,
} from "../types/table-order.js";
import type { SizeState, SizeHost, GridLookup } from "./table-size-model.js";
import type { Table } from "./table-state.js";
import {
  storedTable,
  storedRow,
  storedNode,
  retainedColumn,
} from "./table-state.js";
import { columnView } from "./table-column-lifecycle.js";
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
function checkAxis(axis: TableAxis): void {
  if (axis !== "rows" && axis !== "columns") throw Error("Invalid move axis");
}
const field = (axis: TableAxis) =>
  axis === "rows" ? "rowOrderOwner" : "columnOrderOwner";
export function tableOrderWitness<S extends SizeState>(
  state: S,
  tableId: BlockId,
  axis: "rows",
  gridLookup: GridLookup<S>,
): TableOrderWitness<BlockId>;
export function tableOrderWitness<S extends SizeState>(
  state: S,
  tableId: BlockId,
  axis: "columns",
  gridLookup: GridLookup<S>,
): TableOrderWitness<ColumnId>;
export function tableOrderWitness<S extends SizeState>(
  state: S,
  tableId: BlockId,
  axis: TableAxis,
  gridLookup: GridLookup<S>,
): TableOrderWitness<BlockId> | TableOrderWitness<ColumnId>;
export function tableOrderWitness<S extends SizeState>(
  state: S,
  tableId: BlockId,
  axis: TableAxis,
  gridLookup: GridLookup<S>,
): TableOrderWitness<BlockId> | TableOrderWitness<ColumnId> {
  checkAxis(axis);
  const { rows } = gridLookup(state, tableId),
    table = storedTable(state, tableId),
    v = columnView(state, table);
  return axis === "rows"
    ? { order: [...rows], owner: table.rowOrderOwner ?? null }
    : {
        order: v.order.filter((id) => retainedColumn(v.columns, id).active),
        owner: table.columnOrderOwner ?? null,
      };
}
export function reordered<I extends TableSlot>(
  order: readonly I[],
  targets: readonly NoInfer<I>[],
  before: NoInfer<I> | null,
): I[] {
  if (
    !Array.isArray(targets) ||
    !targets.length ||
    new Set(targets).size !== targets.length
  )
    throw Error("Select adjacent rows or columns");
  const start = order.indexOf(targets[0]!);
  if (start < 0 || !same(order.slice(start, start + targets.length), targets))
    throw Error("Move selection changed; select again");
  if (before !== null && (!order.includes(before) || targets.includes(before)))
    throw Error("Move destination is unavailable");
  const rest = order.filter((id) => !targets.includes(id));
  rest.splice(
    before === null ? rest.length : rest.indexOf(before),
    0,
    ...targets,
  );
  return rest;
}
function validateMove<I extends TableSlot>(
  current: TableOrderWitness<I>,
  intent: MoveOrder<I>,
): I[] {
  if (!same(current, intent.expected))
    throw Error("Table order changed; review the move again");
  return reordered(current.order, intent.targets, intent.before);
}
export function validateTableMove<S extends SizeState>(
  state: S,
  intent: TableMoveCommand,
  gridLookup: GridLookup<S>,
): BlockId[] | ColumnId[] {
  checkAxis(intent.axis);
  return intent.axis === "rows"
    ? validateMove(
        tableOrderWitness(state, intent.table, "rows", gridLookup),
        intent,
      )
    : validateMove(
        tableOrderWitness(state, intent.table, "columns", gridLookup),
        intent,
      );
}
export function validateTableOrderOwners(state: {
  readonly nodes: Readonly<
    Record<
      string,
      {
        readonly type: unknown;
        readonly rowOrderOwner?: unknown;
        readonly columnOrderOwner?: unknown;
      }
    >
  >;
}): void {
  for (const n of Object.values(state.nodes))
    for (const f of ["rowOrderOwner", "columnOrderOwner"] as const)
      if (
        n[f] !== undefined &&
        (n.type !== "table" || typeof n[f] !== "string" || !n[f])
      )
        throw Error("Invalid table order ownership");
}
function orderChange<I extends TableSlot>(
  current: TableOrderWitness<I>,
  intent: MoveOrder<I> | RestoreOrder<I>,
  action: string,
  fail: SizeHost["fail"],
) {
  if (!same(current, intent.expected))
    throw fail("Table order changed; Undo/Redo cannot overwrite it");
  const next =
    intent.kind === "tableMove"
      ? reordered(current.order, intent.targets, intent.before)
      : intent.order;
  if (
    !Array.isArray(next) ||
    !same([...next].sort(), [...current.order].sort())
  )
    throw fail("Move restoration membership changed");
  return { next, owner: intent.kind === "tableMove" ? action : intent.owner };
}
function withOwner(table: Table, axis: TableAxis, owner: string | null): Table {
  const patch = { ...table },
    key = field(axis);
  if (owner === null) delete patch[key];
  else patch[key] = owner;
  return patch;
}
// Move only live slots; retained identities never leave the stored sequence.
function permuteLive<I extends TableSlot>(
  slots: readonly I[],
  next: readonly I[],
  live: (id: I) => boolean,
): I[] {
  let at = 0;
  return slots.map((id) => {
    if (!live(id)) return id;
    const replacement = next[at++];
    if (replacement === undefined)
      throw Error("Move restoration membership changed");
    return replacement;
  });
}
export function executeTableMove<S extends SizeState>(
  state: S,
  intent: TableOrderIntent,
  action: string,
  { write, fail }: SizeHost,
  gridLookup: GridLookup<S>,
): RestoreTableOrder {
  checkAxis(intent.axis);
  const table = storedTable(state, intent.table);
  if (intent.axis === "rows") {
    const current = tableOrderWitness(state, intent.table, "rows", gridLookup),
      { next, owner } = orderChange(current, intent, action, fail);
    write("nodes")[table.id] = {
      ...withOwner(table, "rows", owner),
      rowOrder: permuteLive(
        table.rowOrder || table.children,
        next,
        (id) => storedNode(state, id).live,
      ),
      children: [...next],
    };
    return {
      kind: "restoreTableOrder",
      table: table.id,
      axis: "rows",
      expected: tableOrderWitness(state, table.id, "rows", gridLookup),
      order: current.order,
      owner: current.owner,
    };
  }
  const current = tableOrderWitness(state, intent.table, "columns", gridLookup),
    { next, owner } = orderChange(current, intent, action, fail),
    view = columnView(state, table);
  const patch = {
    ...withOwner(table, "columns", owner),
    columnOrder: permuteLive(
      view.order,
      next,
      (id) => retainedColumn(view.columns, id).active,
    ),
    columns: view.columns,
  };
  for (const row of table.children)
    write("nodes")[row] = {
      ...storedRow(state, row),
      children: next.map((id) => {
        const cell = retainedColumn(view.columns, id).cells[row];
        if (!cell) throw Error("Missing retained column cell");
        return cell;
      }),
    };
  write("nodes")[table.id] = patch;
  return {
    kind: "restoreTableOrder",
    table: table.id,
    axis: "columns",
    expected: tableOrderWitness(state, table.id, "columns", gridLookup),
    order: current.order,
    owner: current.owner,
  };
}
