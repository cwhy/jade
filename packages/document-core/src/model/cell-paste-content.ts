// SPDX-License-Identifier: MPL-2.0
import { initializeFragmentMedia } from "./media.js";
import { createReplica, internAtoms } from "../text/pieces.js";
import type { BlockId, ReplicaId, CharacterId } from "../types/text.js";
import type { RichContent, GridFragment, CellStyle } from "../types/content.js";
import type { TableFormatActive } from "./table-format-model.js";
import type {
  CellState,
  CellHost,
  CellPorts,
  CellNode,
  MutableCellImage,
} from "./cell-state.js";
import { storedCell, storedCellReplica } from "./cell-state.js";
// Identity allocation and property order match the persisted paste protocol.
// Media initialization and table-style ownership use their existing narrow ports.
export function pasteCellContent<S extends CellState, P>(
  state: S,
  fragment: GridFragment,
  cells: readonly BlockId[],
  table: BlockId,
  action: string,
  { write, remember, fail }: CellHost,
  ports: Pick<CellPorts<S, P>, "format">,
): readonly TableFormatActive[] {
  const content = fragment.rows.flat(),
    styleInverses: TableFormatActive[] = [];
  let serial = 0;
  function create(b: RichContent): BlockId {
    const id = `${action}:paste:${serial++}` as BlockId;
    if (state.nodes[id]) throw fail("Pasted identity reused");
    let n: CellNode;
    switch (b.type) {
      case "image": {
        const image: MutableCellImage = {
          id,
          type: b.type,
          live: true,
          ...(b.asset !== undefined ? { asset: b.asset } : {}),
          ...(b.alt !== undefined ? { alt: b.alt } : {}),
          ...(b.width !== undefined ? { width: b.width } : {}),
          ...(b.height !== undefined ? { height: b.height } : {}),
          ...(b.displayWidth !== undefined
            ? { displayWidth: b.displayWidth }
            : {}),
        };
        initializeFragmentMedia(image, b, action, write);
        n = image;
        break;
      }
      case "paragraph":
      case "code": {
        const replica = `${id}:text` as ReplicaId;
        const atoms = b.content
          .flatMap((run) =>
            [...run.text].map((char) => ({ char, marks: run.marks })),
          )
          .map((atom, i) => ({
            ...atom,
            id: `${id}:chars:${i}` as CharacterId,
          }));
        if (state.replicas[replica]) throw fail("Pasted text identity reused");
        n = {
          id,
          type: b.type,
          live: true,
          ...(b.language !== undefined ? { language: b.language } : {}),
          text: replica,
        };
        write("replicas")[replica] = createReplica(
          replica,
          id,
          internAtoms(write("runs"), atoms),
          action,
        );
        break;
      }
      case "ordered_list":
        n = {
          id,
          type: b.type,
          live: true,
          ...(b.order !== undefined ? { order: b.order } : {}),
          children: b.children.map(create),
        };
        break;
      case "bullet_list":
      case "list_item":
        n = { id, type: b.type, live: true, children: b.children.map(create) };
        break;
      default: {
        const unhandled: never = b;
        void unhandled;
        throw fail("Unsupported pasted node");
      }
    }
    write("nodes")[id] = n;
    if (n.text && storedCellReplica(state, n.text).length === 0)
      remember(`${n.text}:empty`, id, 0);
    return id;
  }
  for (const [i, id] of cells.entries()) {
    const blocks = content[i];
    if (!blocks) throw fail("Paste rectangle dimensions differ");
    write("nodes")[id] = {
      ...storedCell(state, id),
      children: blocks.map(create),
      clearOwner: action,
    };
  }
  // Complete the content forest before querying structural membership.
  if (fragment.styles) {
    const groups = new Map<
        string,
        { patch: CellStyle; targets: [BlockId, ...BlockId[]] }
      >(),
      styles = fragment.styles.flat();
    for (const [i, id] of cells.entries()) {
      const patch = styles[i];
      if (!patch) throw fail("Paste rectangle dimensions differ");
      const key = JSON.stringify(patch),
        group = groups.get(key);
      if (group) group.targets.push(id);
      else groups.set(key, { patch, targets: [id] });
    }
    for (const group of groups.values())
      styleInverses.push(
        ports.format(state, { kind: "tableFormat", table, ...group }, action, {
          write,
          remember,
          fail,
        }),
      );
  }
  return styleInverses;
}
