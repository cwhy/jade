// SPDX-License-Identifier: MPL-2.0
// Legacy projection binding and full-command dispatch; algorithms are checked.
import { captureBlockRange, resolveBlockRange } from "../selection/blocks.js";
import { documentView } from "../document/read.js";
import * as query from "./block-deletion-query.js";
import * as model from "./block-deletion-model.js";
const port = {
  captureRange: (...args) => captureBlockRange(...args),
  resolveRange: (...args) => resolveBlockRange(...args),
  view: (...args) => documentView(...args),
};
export const blockDeletionPlan = (state, selection) =>
  query.blockDeletionPlan(state, selection, port);
export const validateBlockDelete = (state, intent) =>
  query.validateBlockDelete(state, intent, port);
export const executeBlockDelete = (state, intent, action, host) =>
  model.executeBlockDelete(state, intent, action, host, port);
// Generic batch traversal waits for the complete command union. The preparation
// it invokes is authority-only and typed separately from transport commands.
export function prepareBlockDeleteIntent(state, intent) {
  if (intent.kind === "batch")
    return {
      ...intent,
      intents: intent.intents.map((item) =>
        prepareBlockDeleteIntent(state, item),
      ),
    };
  if (
    intent.kind !== "deleteBlocks" &&
    !(intent.kind === "blockDeletionActive" && intent.active)
  )
    return intent;
  const original =
    intent.kind === "deleteBlocks"
      ? { range: intent.range, witness: intent.witness }
      : intent.record.original;
  return {
    ...intent,
    prepared: query.prepareBlockDeletion(state, original, port),
  };
}
