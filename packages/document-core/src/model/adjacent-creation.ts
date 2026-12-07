// SPDX-License-Identifier: MPL-2.0
import { holdDisplaySlot, holdSourceEdge } from "./boundary-holds.js";
import { validateSourceEdge, resolveSourceEdge } from "./source-edge-query.js";
import { treeParent } from "./tree.js";
import { createReplica } from "../text/pieces.js";
import { adjacentParagraphTarget, adjacentLeafIds } from "./adjacent-query.js";
import type {
  AdjacentCreationState,
  AdjacentParagraphIntent,
  InsertAdjacentCode,
  AdjacentLeafIntent,
  AdjacentCreationHost,
  CreationDeactivation,
} from "./adjacent-creation-state.js";
export function executeAdjacentParagraph(
  state: AdjacentCreationState,
  intent: AdjacentParagraphIntent,
  action: string,
  host: AdjacentCreationHost,
): CreationDeactivation {
  return executeAdjacentLeaf(state, intent, action, host, "paragraph");
}
export function executeAdjacentCode(
  state: AdjacentCreationState,
  intent: InsertAdjacentCode,
  action: string,
  host: AdjacentCreationHost,
): CreationDeactivation {
  if (state.nodes[intent.block]?.type !== "paragraph")
    throw host.fail("Code insertion requires a paragraph boundary");
  return executeAdjacentLeaf(
    state,
    { ...intent, side: "after" },
    action,
    host,
    "code",
  );
}
function executeAdjacentLeaf(
  state: AdjacentCreationState,
  intent: AdjacentLeafIntent,
  action: string,
  host: AdjacentCreationHost,
  type: "paragraph" | "code",
): CreationDeactivation {
  if (intent.sourceEdge !== undefined)
    validateSourceEdge(state, intent.sourceEdge, intent.block);
  const boundaryHold = intent.sourceEdge
    ? holdSourceEdge(state, intent.sourceEdge, action, host)
    : null;
  const containerEdge = intent.containerEdge
    ? host.validateContainer(intent)
    : null;
  const displayHolds = holdDisplaySlot(
    state,
    containerEdge?.display,
    action,
    host,
  );
  const target = intent.sourceEdge
    ? resolveSourceEdge(state, intent.sourceEdge, intent.side)
    : intent.block;
  host.reviveBoundary(target);
  const physical = adjacentParagraphTarget(
      state,
      target,
      intent.side,
      host.fail,
    ),
    parent = containerEdge
      ? state.nodes[containerEdge.parent]
      : physical.parent,
    { id, text } = adjacentLeafIds(action, type);
  if (state.nodes[id] || state.replicas[text])
    throw host.fail("Paragraph identity reused");
  if (!parent) throw host.fail("Paragraph parent is unavailable");
  let scope = parent;
  while (scope.type !== "doc" && scope.type !== "cell") {
    const ancestor = treeParent(state, scope.id);
    if (!ancestor) throw host.fail("Paragraph scope is unavailable");
    scope = ancestor;
  }
  host.write("nodes")[id] = { id, type, live: true, text };
  host.write("replicas")[text] = createReplica(text, id, [], action);
  host.remember(text + ":empty", id, 0);
  host.register({
    id: action,
    kind: type,
    root: id,
    members: [id],
    children: [],
    parent: parent.id,
    scope: scope.id,
    clearOwner: state.nodes[scope.id]?.clearOwner ?? null,
    sourceInverse: { kind: "batch", intents: [] },
    sourceApplied: true,
    contentApplied: true,
    contentInverse: { kind: "batch", intents: [] },
    holds: {},
    after: null,
    before: null,
    boundary: {
      anchor: intent.block,
      side: intent.side,
      ...(intent.sourceEdge
        ? {
            ...(containerEdge
              ? { containerEdge: structuredClone(containerEdge) }
              : {}),
            sourceEdge: structuredClone(intent.sourceEdge),
          }
        : {}),
    },
    ...(boundaryHold ? { boundaryHold } : {}),
    ...(displayHolds ? { displayHolds } : {}),
    acceptedAt: state.revision + 1,
  });
  host.attach(action);
  return { kind: "creationActive", creation: action, active: false };
}
