// SPDX-License-Identifier: MPL-2.0
import { prepareInlineFormat } from "./inline-format-plan.js";
import type { InlineFormatIntent } from "./inline-format-plan.js";
import type { FormattingAtom } from "../types/formatting.js";
import type {
  CellFormatOptions,
  InlineFormatOptions,
} from "../types/text-formatting.js";
import type { CellSelection } from "../types/selection.js";
import type { DocumentTopology } from "../types/document.js";
import type { BlockId } from "../types/text.js";

export interface CellFormatPort<S> {
  resolve(
    state: S,
    selection: CellSelection,
  ): { readonly cells: readonly (readonly BlockId[])[] };
  text(state: S, block: BlockId): readonly FormattingAtom[];
}
export interface CellFormatTargets {
  readonly atoms: readonly FormattingAtom[];
  readonly cells: number;
}
// Whole-cell formatting includes code. It does not share the text-range code
// skipping policy, but both paths prepare the same formatting commands.
export function cellFormatTargets<S extends DocumentTopology>(
  state: S,
  selection: CellSelection,
  host: CellFormatPort<S>,
): CellFormatTargets {
  const cells = host.resolve(state, selection).cells.flat(),
    atoms: FormattingAtom[] = [];
  function walk(id: BlockId): void {
    const node = state.nodes[id];
    if (!node?.live) throw Error("Selected content is unavailable");
    if (node.text) {
      for (const atom of host.text(state, id)) atoms.push(atom);
    } else for (const child of node.children || []) walk(child);
  }
  for (const id of cells) walk(id);
  return { atoms, cells: cells.length };
}
function assertCellOptions(
  options: InlineFormatOptions,
): asserts options is CellFormatOptions {
  if (options.property === "link")
    throw Error("Use a text selection to edit a link");
}
export function prepareCellFormat<S extends DocumentTopology>(
  state: S,
  selection: CellSelection,
  options: CellFormatOptions,
  host: CellFormatPort<S>,
): InlineFormatIntent | null {
  // Keep runtime rejection for JavaScript callers at the transitional adapter.
  assertCellOptions(options);
  return prepareInlineFormat(
    cellFormatTargets(state, selection, host).atoms,
    options,
  );
}
