// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
import type { ColumnSizeValue } from "../types/table-appearance.js";
import type {
  DistributionWitness,
  DistributeColumnsCommand,
  RestoreDistributedWidths,
} from "../types/table-distribution.js";
import type { SizeState, SizeHost, GridLookup } from "./table-size-model.js";
import { storedTable, retainedColumn } from "./table-state.js";
import { columnView } from "./table-column-lifecycle.js";
import {
  columnResizeWitness,
  executeColumnResize,
  MIN_COLUMN_WIDTH,
  MAX_COLUMN_WIDTH,
} from "./table-size-model.js";
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
export function distributionWitness<S extends SizeState>(
  state: S,
  tableId: BlockId,
  gridLookup: GridLookup<S>,
): DistributionWitness {
  gridLookup(state, tableId);
  const v = columnView(state, storedTable(state, tableId));
  return {
    table: tableId,
    columns: v.order
      .filter((id) => retainedColumn(v.columns, id).active)
      .map((id) => columnResizeWitness(state, tableId, id, gridLookup)),
  };
}
export function distributionWidth(witness: DistributionWitness): number {
  const total = witness.columns.reduce(
      (n, c) => n + (c.widths[0].width?.[0] ?? 200),
      0,
    ),
    width = Math.max(MIN_COLUMN_WIDTH, total / witness.columns.length);
  if (!Number.isFinite(width) || width > MAX_COLUMN_WIDTH)
    throw Error("Distributed width exceeds the supported size");
  return width;
}
export function validateDistribution<S extends SizeState>(
  state: S,
  intent: DistributeColumnsCommand,
  gridLookup: GridLookup<S>,
): DistributionWitness {
  const now = distributionWitness(state, intent.table, gridLookup);
  if (!same(now, intent.expected))
    throw Error("Table widths or structure changed; review distribution again");
  distributionWidth(now);
  return now;
}
export function executeDistribution<S extends SizeState>(
  state: S,
  intent: DistributeColumnsCommand | RestoreDistributedWidths,
  action: string,
  host: SizeHost,
  gridLookup: GridLookup<S>,
): RestoreDistributedWidths {
  const now = distributionWitness(state, intent.table, gridLookup);
  if (!same(now, intent.expected))
    throw host.fail(
      "Table widths or structure changed; Undo/Redo cannot overwrite them",
    );
  let values: readonly (readonly ColumnSizeValue[])[];
  if (intent.kind === "tableDistributeColumns") {
    const width = distributionWidth(now);
    values = now.columns.map((c) =>
      c.widths.map((x) => ({ id: x.id, width: [width], owner: action })),
    );
  } else values = intent.values;
  if (!Array.isArray(values) || values.length !== now.columns.length)
    throw host.fail("Distribution restoration changed");
  const inverses = now.columns.map((c, i) =>
    executeColumnResize(
      state,
      {
        kind: "restoreColumnWidth",
        table: now.table,
        column: c.column,
        expected: c,
        values: values[i]!, // Matching lengths checked above; resize checks each cell identity.
      },
      action,
      host,
      gridLookup,
    ),
  );
  return {
    kind: "restoreDistributedWidths",
    table: now.table,
    expected: distributionWitness(state, now.table, gridLookup),
    values: inverses.map((x) => x.values),
  };
}
