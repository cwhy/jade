// SPDX-License-Identifier: MPL-2.0
import { captureBlockRange } from "../selection/block-query.js";
import type { BlockId } from "../types/text.js";
import type {
  DocumentTopology,
  DocumentReadView,
  BlockSelectionView,
} from "../types/document.js";
import type { BlockSelection } from "../types/selection.js";
import type {
  BlockDeletePreview,
  BlockDeleteCommand,
  BlockDeletePlan,
} from "../types/deletion.js";
type State = DocumentTopology & { readonly epoch: number };
type ReadView = BlockSelectionView &
  Pick<DocumentReadView, "order" | "length" | "gapAt">;
export interface BlockDeletionReadPort<S extends State, W> {
  deletion(
    state: S,
    range: BlockSelection,
  ): {
    readonly range: BlockSelection;
    readonly witness: W;
    readonly ids: readonly BlockId[];
  };
}
export interface BlockDeletionPlanPort<S extends State, W>
  extends BlockDeletionReadPort<S, W> {
  readonly replacement: BlockId;
  view(state: S): ReadView;
  apply(state: S, intent: BlockDeleteCommand<W>): S;
}
export function previewBlockDelete<S extends State, W>(
  state: S,
  range: BlockSelection,
  port: BlockDeletionReadPort<S, W>,
): BlockDeletePreview<W> {
  const plan = port.deletion(state, range);
  return {
    version: 1,
    kind: "blocks",
    range: plan.range,
    witness: plan.witness,
  };
}
export function planDeleteBlocks<S extends State, W>(
  state: S,
  range: BlockSelection,
  port: BlockDeletionPlanPort<S, W>,
  {
    preview = previewBlockDelete(state, range, port),
  }: { preview?: BlockDeletePreview<W> } = {},
): BlockDeletePlan<S, W> {
  if (preview.version !== 1 || preview.kind !== "blocks")
    throw Error("Review block deletion first");
  const intent: BlockDeleteCommand<W> = {
      kind: "deleteBlocks",
      range: preview.range,
      witness: preview.witness,
    },
    next = port.apply(state, intent),
    view = port.view(next);
  const replacement = port.replacement;
  const before = port.view(state),
    selected = new Set(port.deletion(state, range).ids);
  const first = before.order.findIndex((id) => selected.has(id));
  const right = before.order
    .slice(Math.max(0, first))
    .find((id) => !selected.has(id) && view.node(id)?.text);
  const left = before.order
    .slice(0, Math.max(0, first))
    .reverse()
    .find((id) => view.node(id)?.text);
  const candidates = view.order.filter((id) => view.node(id)?.text);
  const after = view.node(replacement)?.text
    ? view.gapAt(replacement, 0)
    : right
      ? view.gapAt(right, 0)
      : left
        ? view.gapAt(left, view.length(left))
        : candidates.length
          ? view.gapAt(candidates[0]!, 0)
          : null;
  if (after) return { intent, state: next, after };
  const image = Object.values(next.nodes).find(
    (n) => n.live && n.type === "image",
  );
  if (!image) throw Error("No surviving selection target");
  return {
    intent,
    state: next,
    selection: captureBlockRange(next, view, image.id),
  };
}
