// SPDX-License-Identifier: MPL-2.0
import { validateContainerEdge } from "./container-edge.js";
import { registerCreation } from "./creation-registration.js";
import {
  attachCreation,
  reviveCreationBoundary,
} from "./creation-lifecycle.js";
import * as mutation from "./adjacent-creation.js";
export { adjacentParagraphTarget } from "./adjacent-query.js";
// The adjacent reducer registers its initial leaf through the shared registry.
const creationHost = (state, host) => ({
  execute: (intent, action) => host.execute(intent, action),
  write: (key) => host.write(key),
  remember: (id, block, offset) => host.remember(id, block, offset),
  fail: host.fail,
  validateContainer: (intent) => validateContainerEdge(state, intent),
  reviveBoundary: (block) => reviveCreationBoundary(state, block, host),
  register: (record) => registerCreation(state, record, host),
  attach: (id) => attachCreation(state, state.creations[id], host),
});
export const executeAdjacentParagraph = (state, intent, action, host) =>
  mutation.executeAdjacentParagraph(
    state,
    intent,
    action,
    creationHost(state, host),
  );
export const executeAdjacentCode = (state, intent, action, host) =>
  mutation.executeAdjacentCode(
    state,
    intent,
    action,
    creationHost(state, host),
  );
