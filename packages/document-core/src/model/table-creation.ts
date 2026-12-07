// SPDX-License-Identifier: MPL-2.0
import { createReplica } from "../text/pieces.js";
import type { TextPoint } from "../types/selection.js";
import type { BlockId, ReplicaId } from "../types/text.js";
import type { CreateTableCommand } from "../types/table-commands.js";
import type { TableState, TableNode } from "./table-state.js";
import type {
  TableCreationHost,
  TableCreationIntent,
  TableCreationActive,
  TableCreationManifest,
} from "./table-creation-state.js";
import {
  storedNode,
  storedTable,
  setTableContentActive,
} from "./table-state.js";
import { treeParent } from "./tree.js";
const shape = (node: TableNode): TableCreationManifest => {
  const { live, retiredBy, ...value } = node;
  if (value.type === "table") delete value.tableCreationOwner;
  return value;
};
export function validateTableCreate(
  state: TableState,
  intent: CreateTableCommand,
  { resolve, fail }: Pick<TableCreationHost, "resolve" | "fail">,
): { point: TextPoint; parent: Extract<TableNode, { type: "doc" }> } {
  if (
    Object.keys(intent).some(
      (k) => !["kind", "at", "rows", "columns"].includes(k),
    ) ||
    !Number.isInteger(intent.rows) ||
    !Number.isInteger(intent.columns) ||
    intent.rows < 1 ||
    intent.rows > 20 ||
    intent.columns < 1 ||
    intent.columns > 12
  )
    throw fail("Choose 1–20 rows and 1–12 columns");
  const point = resolve(intent.at),
    node = state.nodes[point.block],
    parent = treeParent(state, point.block);
  if (
    node?.type !== "paragraph" ||
    parent?.type !== "doc" ||
    !node.text ||
    point.offset !== state.replicas[node.text]?.length
  )
    throw fail(
      "Place the caret at the end of a body paragraph to insert a table",
    );
  return { point, parent };
}
export function executeTableCreate(
  state: TableState,
  intent: TableCreationIntent,
  action: string,
  { write, remember, resolve, fail }: TableCreationHost,
): TableCreationActive {
  if (intent.kind === "tableCreate") {
    const { point, parent } = validateTableCreate(state, intent, {
        resolve,
        fail,
      }),
      table = (action + ":table") as BlockId,
      nodes: BlockId[] = [],
      texts: ReplicaId[] = [];
    const put = (node: TableNode) => {
      if (state.nodes[node.id]) throw fail("Table identity reused");
      write("nodes")[node.id] = node;
      nodes.push(node.id);
    };
    const rows: BlockId[] = [];
    for (let r = 0; r < intent.rows; r++) {
      const row = `${table}:row:${r}` as BlockId,
        cells: BlockId[] = [];
      for (let c = 0; c < intent.columns; c++) {
        const cell = `${row}:cell:${c}` as BlockId,
          paragraph = (cell + ":paragraph") as BlockId,
          text = (paragraph + ":text") as ReplicaId;
        if (state.replicas[text] || state.boundaries[text + ":empty"])
          throw fail("Table text identity reused");
        put({ id: paragraph, type: "paragraph", live: true, text });
        write("replicas")[text] = createReplica(text, paragraph, [], action);
        texts.push(text);
        remember(text + ":empty", paragraph, 0);
        put({
          id: cell,
          type: "cell",
          live: true,
          children: [paragraph],
          colwidth: [200],
        });
        cells.push(cell);
      }
      put({ id: row, type: "row", live: true, children: cells });
      rows.push(row);
    }
    put({
      id: table,
      type: "table",
      live: true,
      children: rows,
      tableCreationOwner: action,
    });
    const children = [...parent.children];
    children.splice(children.indexOf(point.block) + 1, 0, table);
    write("nodes")[parent.id] = { ...parent, children };
    return {
      kind: "tableCreationActive",
      table,
      parent: parent.id,
      after: point.block,
      active: false,
      expected: action,
      texts,
      manifest: nodes.map((id) =>
        structuredClone(shape(storedNode(state, id))),
      ),
    };
  }
  const table = state.nodes[intent.table],
    parent = state.nodes[intent.parent];
  if (
    !table ||
    table.type !== "table" ||
    table.tableCreationOwner !== intent.expected ||
    table.live === intent.active ||
    !parent?.live ||
    parent.type !== "doc"
  )
    throw fail("Table creation changed; cannot undo this insertion");
  if (
    !intent.active &&
    (!parent.children.includes(table.id) ||
      treeParent(state, table.id)?.id !== parent.id)
  )
    throw fail("Table moved; cannot undo this insertion");
  if (intent.active && !parent.children.includes(intent.after))
    throw fail("Table insertion boundary was removed");
  for (const original of intent.manifest) {
    const current = state.nodes[original.id];
    if (
      !current ||
      current.live === intent.active ||
      JSON.stringify(shape(current)) !== JSON.stringify(original)
    )
      throw fail("Table has structural changes; Undo cannot remove them");
  }
  for (const id of intent.texts) {
    const replica = state.replicas[id];
    if (!replica || replica.length || replica.retired !== intent.active)
      throw fail("Table has content; Undo cannot remove it");
  }
  setTableContentActive(
    state,
    intent.manifest,
    intent.texts,
    intent.active,
    action,
    write,
  );
  write("nodes")[table.id] = {
    ...storedTable(state, table.id),
    tableCreationOwner: action,
  };
  const children = parent.children.filter((id) => id !== table.id);
  if (intent.active)
    children.splice(children.indexOf(intent.after) + 1, 0, table.id);
  write("nodes")[parent.id] = { ...parent, children };
  return { ...intent, active: !intent.active, expected: action };
}
