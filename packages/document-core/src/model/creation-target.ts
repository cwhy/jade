// SPDX-License-Identifier: MPL-2.0
import { attachCreation, isLeafCreation } from "./creation-geometry.js";
import { creationExtent, reviewCreationScope } from "./creation-queries.js";
import { setCreationVisibility } from "./creation-visibility.js";
import type { ContainerNode } from "../types/document.js";
import type { PlainTextInsert } from "../types/text-commands.js";
import type {
  CreationGeometryHost,
  CreationGeometryRead,
  CreationGeometryRecord,
} from "./creation-geometry.js";
import type { CreationScopeRecord } from "./creation-query-state.js";
import type { PartitionCommand } from "./flow-family-query.js";

export type CreationTargetCommand = Pick<
  | PlainTextInsert
  | Extract<PartitionCommand, { readonly kind: "listEnter" | "proseEnter" }>,
  "kind" | "at"
>;
export interface CreationTargetRead extends CreationGeometryRead {
  readonly creations: Readonly<
    Record<string, CreationGeometryRecord & CreationScopeRecord>
  >;
}
// A retired root can lack children. Only its identity is needed to rebuild it.
type TargetRoot<Node = CreationGeometryRead["nodes"][string]> =
  Node extends ContainerNode ? Omit<Node, "children"> : Node;

// Works on the retained address before the authored gap can be resolved.
export function prepareCreationTarget(
  state: CreationTargetRead,
  intent: CreationTargetCommand,
  host: CreationGeometryHost,
): void {
  const gap = intent.at;
  const id =
    gap?.codec === 3
      ? state.boundaries[gap.boundary]?.block
      : gap?.text === undefined
        ? undefined
        : state.replicas[gap.text]?.owner;
  if (id === undefined) return;
  const node = state.nodes[id];
  const record = node?.creation && state.creations[node.creation];
  if (!record || !node?.creationHidden) return;

  reviewCreationScope(state, record, host.fail);
  creationExtent(state, record, host.fail);
  // Revive only the grammatical context. The erased pasted text stays erased.
  if (intent.kind === "listEnter") {
    for (const member of record.members)
      setCreationVisibility(state, member, true, host);
  } else {
    for (const member of new Set([record.root, record.children[0], id]))
      if (member) setCreationVisibility(state, member, true, host);
  }
  const children = record.children.filter((key) => {
    const child = state.nodes[key];
    if (!child) throw host.fail("Created target child is unavailable");
    return child.live;
  });
  if (!isLeafCreation(record)) {
    const nodes = host.write("nodes");
    const root: TargetRoot | undefined = state.nodes[record.root];
    if (
      !root ||
      root.type === "paragraph" ||
      root.type === "code" ||
      root.type === "image" ||
      root.type === "text_field"
    )
      throw host.fail("Created target root is unavailable");
    nodes[record.root] = { ...root, children };
  }
  attachCreation(state, record, host);
}
