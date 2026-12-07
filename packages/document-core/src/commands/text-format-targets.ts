// SPDX-License-Identifier: MPL-2.0
import { ReviewRequired } from "../selection/text-query.js";
import type { TextSelection } from "../types/selection.js";
import type { BlockId } from "../types/text.js";
import type { LogicalDocumentView } from "../types/read-view.js";
import type { FormattingAtom } from "./inline-format-plan.js";

export interface TextFormatPort<S> {
  resolve(state: S, range: TextSelection): unknown;
  // Captured display IDs may name structural boundaries. Only located backing
  // characters enter the returned formatting targets.
  locate(state: S, id: string): { readonly block: BlockId } | undefined;
  view(state: S): Pick<LogicalDocumentView, "node" | "sourceId">;
  text(state: S, block: BlockId): readonly FormattingAtom[];
}
export interface TextFormatTargets {
  readonly atoms: readonly FormattingAtom[];
  readonly skippedCode: boolean;
}
export function textFormatTargets<S extends { readonly epoch: number }>(
  state: S,
  range: TextSelection,
  host: TextFormatPort<S>,
): TextFormatTargets {
  if (range?.kind || range?.version !== 1 || range.epoch !== state.epoch)
    throw new ReviewRequired("Choose text in the current document");
  host.resolve(state, range);
  // Never widen captured identities to include a teammate's later insertion.
  const ids = new Set(range.slices.flatMap((s) => s.atoms.map((a) => a.id)));
  const atoms: FormattingAtom[] = [],
    blocks = new Map<BlockId, ReadonlyMap<string, FormattingAtom>>();
  let view: ReturnType<TextFormatPort<S>["view"]> | undefined,
    skippedCode = false;
  for (const id of ids) {
    const found = host.locate(state, id);
    if (!found) continue;
    view ??= host.view(state);
    const source = view.sourceId(found.block),
      node = source ? view.node(source) : undefined;
    if (!node) throw new ReviewRequired("Selected content is unavailable");
    if (node.type === "code") {
      skippedCode = true;
      continue;
    }
    let content = blocks.get(found.block);
    if (!content) {
      content = new Map(host.text(state, found.block).map((a) => [a.id, a]));
      blocks.set(found.block, content);
    }
    const atom = content.get(id);
    if (!atom) throw new ReviewRequired("Selected content is unavailable");
    atoms.push(atom);
  }
  return { atoms, skippedCode };
}
