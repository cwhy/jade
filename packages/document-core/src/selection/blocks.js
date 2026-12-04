// SPDX-License-Identifier: MPL-2.0
// Legacy state-to-view wiring; capture and freshness checks live in TypeScript.
import { selectionStructure } from "./structure.js";
import * as query from "./block-query.js";
export const captureBlockRange = (state, anchor, focus = anchor) =>
  query.captureBlockRange(state, selectionStructure(state), anchor, focus);
export const resolveBlockRange = (state, range) =>
  query.resolveBlockRange(state, selectionStructure(state), range);
