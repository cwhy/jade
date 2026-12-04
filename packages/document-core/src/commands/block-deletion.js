// SPDX-License-Identifier: MPL-2.0
// Bind the still-JS authority and operation envelope to the checked planner.
import { apply } from "../model/engine.js";
import { documentView } from "../document/read.js";
import { blockDeletionPlan } from "../model/block-deletion.js";
import * as query from "./block-delete-plan.js";
const reader = { deletion: blockDeletionPlan };
export const previewBlockDelete = (state, range) =>
  query.previewBlockDelete(state, range, reader);
export const planDeleteBlocks = (state, range, op, options) =>
  query.planDeleteBlocks(
    state,
    range,
    {
      ...reader,
      replacement: op.id + ":block-replacement",
      view: documentView,
      apply: (current, intent) => apply(current, { ...op, intent }),
    },
    options,
  );
