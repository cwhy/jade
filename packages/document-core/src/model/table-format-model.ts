// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
import type { CellStyle } from "../types/content.js";
import type {
  FormatTableCommand,
  CellStylePatch,
} from "../types/table-appearance.js";
import type { TableNode } from "./table-state.js";
import type { GridLookup } from "./table-size-model.js";
import { CELL_STYLE_PROPERTIES, checkTableStyle } from "./table-style.js";

export type HeaderStyle = { readonly headerRow: boolean | null };
type StyleValues = CellStyle & HeaderStyle;
export type StyleEntry<V> = {
  [K in keyof V]: { readonly property: K; readonly value: V[K] };
}[keyof V];
export type StyleLayer<V> = StyleEntry<V> & {
  readonly id: string;
  readonly active: boolean;
};
export interface StyleLedger<V> {
  readonly base: V;
  readonly present: readonly (keyof V)[];
  readonly layers: readonly StyleLayer<V>[];
}
type Styled<N extends TableNode> = N &
  (N extends { type: "table" }
    ? Partial<HeaderStyle> & {
        readonly tableFormats?: StyleLedger<HeaderStyle>;
      } & { readonly [K in keyof CellStyle]?: never }
    : N extends { type: "cell" }
      ? Partial<CellStyle> & {
          readonly tableFormats?: StyleLedger<CellStyle>;
          readonly headerRow?: never;
        }
      : { readonly tableFormats?: never } & {
          readonly [K in keyof StyleValues]?: never;
        });
type Distribute<N extends TableNode> = N extends TableNode ? Styled<N> : never;
export type FormatNode = Distribute<TableNode>;
type StyledTable = Extract<FormatNode, { type: "table" }>;
type StyledCell = Extract<FormatNode, { type: "cell" }>;
export interface FormatState {
  readonly nodes: Readonly<Record<string, FormatNode>>;
}
interface FormatHost {
  write(key: "nodes"): Record<string, FormatNode>;
  fail(message: string): Error;
}
export interface TableFormatActive {
  readonly kind: "tableFormatActive";
  readonly table: BlockId;
  readonly targets: readonly [BlockId, ...BlockId[]];
  readonly target: string;
  readonly active: boolean;
}
const equal = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
const properties = (n: FormatNode): readonly (keyof StyleValues)[] =>
  n.type === "table"
    ? ["headerRow"]
    : n.type === "cell"
      ? CELL_STYLE_PROPERTIES
      : [];

function project<V>(ledger: StyleLedger<V>): V {
  const result = { ...ledger.base };
  for (const layer of ledger.layers)
    if (layer.active) result[layer.property] = layer.value;
  return result;
}
function retainedDefault<V>(ledger: StyleLedger<V>, key: keyof V): boolean {
  return (
    ledger.present.includes(key) &&
    !ledger.layers.some((layer) => layer.active && layer.property === key)
  );
}
function initialHeader(n: StyledTable): StyleLedger<HeaderStyle> {
  return {
    base: { headerRow: n.headerRow ?? null },
    present: Object.hasOwn(n, "headerRow") ? ["headerRow"] : [],
    layers: [],
  };
}
function initialCell(n: StyledCell): StyleLedger<CellStyle> {
  return {
    base: {
      background: n.background ?? null,
      verticalAlign: n.verticalAlign ?? null,
      textAlign: n.textAlign ?? null,
    },
    present: CELL_STYLE_PROPERTIES.filter((key) => Object.hasOwn(n, key)),
    layers: [],
  };
}
type LedgerChange<V> =
  | { readonly kind: "add"; readonly entries: readonly StyleEntry<V>[] }
  | {
      readonly kind: "toggle";
      readonly target: string;
      readonly active: boolean;
    };
function changeLedger<V>(
  ledger: StyleLedger<V>,
  change: LedgerChange<V>,
  action: string,
  fail: FormatHost["fail"],
): StyleLedger<V> {
  if (
    change.kind === "add" &&
    ledger.layers.some((layer) => layer.id === action)
  )
    throw fail("Table formatting identity reused");
  const layers =
    change.kind === "add"
      ? [
          ...ledger.layers,
          ...change.entries.map((entry) => ({
            id: action,
            property: entry.property,
            value: structuredClone(entry.value),
            active: true,
          })),
        ]
      : ledger.layers.map((layer) =>
          layer.id === change.target
            ? { ...layer, active: change.active }
            : layer,
        );
  return { base: ledger.base, present: ledger.present, layers };
}
function materializeHeader(
  n: StyledTable,
  ledger: StyleLedger<HeaderStyle>,
): StyledTable {
  const next = { ...n, tableFormats: ledger },
    value = project(ledger).headerRow;
  if (value === null && !retainedDefault(ledger, "headerRow"))
    delete next.headerRow;
  else next.headerRow = value;
  return next;
}
function setCellValue<K extends keyof CellStyle>(
  node: { -readonly [P in keyof CellStyle]?: CellStyle[P] },
  key: K,
  value: CellStyle[K],
): void {
  node[key] = value;
}
function materializeCell(
  n: StyledCell,
  ledger: StyleLedger<CellStyle>,
): StyledCell {
  const next = { ...n, tableFormats: ledger },
    values = project(ledger);
  // Valid ledgers contain exactly these keys; retain their serialized order.
  for (const key of Object.keys(ledger.base) as (keyof CellStyle)[]) {
    if (values[key] === null && !retainedDefault(ledger, key)) delete next[key];
    else setCellValue(next, key, values[key]);
  }
  return next;
}
function cellEntries(patch: CellStylePatch): StyleEntry<CellStyle>[] {
  // Preserve property order in accepted commands and retained history.
  return Object.entries(patch).map(
    ([property, value]): StyleEntry<CellStyle> => {
      switch (property) {
        case "background":
          checkTableStyle(property, value);
          return { property, value };
        case "verticalAlign":
          checkTableStyle(property, value);
          return { property, value };
        case "textAlign":
          checkTableStyle(property, value);
          return { property, value };
        default:
          throw Error("Invalid cell style");
      }
    },
  );
}
export function validateTableFormat<S extends FormatState>(
  state: S,
  intent: FormatTableCommand,
  gridLookup: GridLookup<S>,
): readonly BlockId[] {
  const grid = gridLookup(state, intent.table),
    cells = new Set(grid.cells.flat()),
    targets = intent.targets,
    patch = intent.patch;
  if (
    !Array.isArray(targets) ||
    !targets.length ||
    new Set(targets).size !== targets.length ||
    !patch ||
    typeof patch !== "object" ||
    Array.isArray(patch) ||
    !Object.keys(patch).length
  )
    throw Error("Invalid table formatting targets/patch");
  const header = Object.hasOwn(patch, "headerRow");
  if (
    (header &&
      (targets.length !== 1 ||
        targets[0] !== intent.table ||
        Object.keys(patch).length !== 1)) ||
    (!header && targets.some((id) => !cells.has(id)))
  )
    throw Error("Table formatting targets changed");
  for (const [key, value] of Object.entries(patch)) {
    checkTableStyle(key, value);
    if (!header && !(CELL_STYLE_PROPERTIES as readonly string[]).includes(key))
      throw Error("Invalid cell style");
  }
  return targets;
}
export function executeTableFormat<S extends FormatState>(
  state: S,
  intent: FormatTableCommand | TableFormatActive,
  action: string,
  { write, fail }: FormatHost,
  gridLookup: GridLookup<S>,
): TableFormatActive {
  const targets = intent.targets;
  if (intent.kind === "tableFormat")
    validateTableFormat(state, intent, gridLookup);
  else {
    gridLookup(state, intent.table);
    for (const id of targets) {
      const n = state.nodes[id];
      if (
        !n?.live ||
        !n.tableFormats ||
        !n.tableFormats.layers.some((layer) => layer.id === intent.target)
      )
        throw fail(
          "Formatted target is unavailable; restore its structure before Undo",
        );
    }
  }
  for (const id of targets) {
    const n = state.nodes[id];
    if (!n || (n.type !== "table" && n.type !== "cell"))
      throw fail("Table formatting targets changed");
    if (n.type === "table") {
      let change: LedgerChange<HeaderStyle>;
      if (intent.kind === "tableFormat") {
        if (intent.patch.headerRow === undefined)
          throw fail("Table formatting targets changed");
        change = {
          kind: "add",
          entries: [{ property: "headerRow", value: intent.patch.headerRow }],
        };
      } else
        change = {
          kind: "toggle",
          target: intent.target,
          active: intent.active,
        };
      write("nodes")[id] = materializeHeader(
        n,
        changeLedger(n.tableFormats ?? initialHeader(n), change, action, fail),
      );
    } else {
      let change: LedgerChange<CellStyle>;
      if (intent.kind === "tableFormat") {
        if (intent.patch.headerRow !== undefined)
          throw fail("Table formatting targets changed");
        change = { kind: "add", entries: cellEntries(intent.patch) };
      } else
        change = {
          kind: "toggle",
          target: intent.target,
          active: intent.active,
        };
      write("nodes")[id] = materializeCell(
        n,
        changeLedger(n.tableFormats ?? initialCell(n), change, action, fail),
      );
    }
  }
  return {
    kind: "tableFormatActive",
    table: intent.table,
    targets: [...targets],
    target: intent.kind === "tableFormat" ? action : intent.target,
    active: intent.kind === "tableFormat" ? false : !intent.active,
  };
}
function validateLedger<V extends Partial<StyleValues>>(
  n: FormatNode,
  ledger: StyleLedger<V>,
  keys: readonly (keyof V & keyof StyleValues)[],
): void {
  if (
    !ledger ||
    typeof ledger !== "object" ||
    !ledger.base ||
    typeof ledger.base !== "object" ||
    Array.isArray(ledger.base) ||
    !Array.isArray(ledger.layers) ||
    !Array.isArray(ledger.present) ||
    new Set(ledger.present).size !== ledger.present.length ||
    ledger.present.some((key) => !keys.includes(key)) ||
    !equal(Object.keys(ledger.base).sort(), [...keys].sort())
  )
    throw Error("Invalid table format ledger");
  for (const [key, value] of Object.entries(ledger.base))
    checkTableStyle(key, value);
  const seen = new Set<string>();
  for (const layer of ledger.layers) {
    const key = JSON.stringify([layer.id, layer.property]);
    if (
      typeof layer.id !== "string" ||
      !layer.id ||
      seen.has(key) ||
      !keys.includes(layer.property) ||
      typeof layer.active !== "boolean"
    )
      throw Error("Invalid table format contribution");
    seen.add(key);
    checkTableStyle(layer.property, layer.value);
  }
  const values = project(ledger);
  for (const key of keys)
    if (
      !equal(n[key] ?? null, values[key]) ||
      Object.hasOwn(n, key) !==
        (values[key] !== null || retainedDefault(ledger, key))
    )
      throw Error("Table formatting projection mismatch");
}
export function validateTableFormats(state: FormatState): void {
  for (const n of Object.values(state.nodes)) {
    for (const key of [...CELL_STYLE_PROPERTIES, "headerRow"] as const)
      if (n[key] !== undefined) {
        if (!properties(n).includes(key)) throw Error("Style on invalid node");
        checkTableStyle(key, n[key]);
      }
    if (n.tableFormats === undefined) continue;
    if (n.type === "table") validateLedger(n, n.tableFormats, ["headerRow"]);
    else if (n.type === "cell")
      validateLedger(n, n.tableFormats, CELL_STYLE_PROPERTIES);
    else throw Error("Invalid table format ledger");
  }
}
