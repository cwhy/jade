import { captureBlockRange } from "../selection/blocks.js";
// SPDX-License-Identifier: MPL-2.0
import { apply } from "../model/engine.js";
import { documentView } from "../document/read.js";
import { blockDeletionPlan } from "../model/block-deletion.js";
export function previewBlockDelete(state, range) {
  const plan = blockDeletionPlan(state, range);
  return {
    version: 1,
    kind: "blocks",
    range: plan.range,
    witness: plan.witness,
  };
}
export function planDeleteBlocks(
  state,
  range,
  op,
  { preview = previewBlockDelete(state, range) } = {},
) {
  if (preview.version !== 1 || preview.kind !== "blocks")
    throw Error("Review block deletion first");
  const intent = {
      kind: "deleteBlocks",
      range: preview.range,
      witness: preview.witness,
    },
    next = apply(state, { ...op, intent }),
    view = documentView(next);
  const replacement = op.id + ":block-replacement";
  const before = documentView(state),
    selected = new Set(blockDeletionPlan(state, range).ids);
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
          ? view.gapAt(candidates[0], 0)
          : null;
  if (after) return { intent, state: next, after };
  const image = Object.values(next.nodes).find(
    (n) => n.live && n.type === "image",
  );
  if (!image) throw Error("No surviving selection target");
  return { intent, state: next, selection: captureBlockRange(next, image.id) };
}
