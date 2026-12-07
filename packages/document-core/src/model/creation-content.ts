// SPDX-License-Identifier: MPL-2.0
import { syncDisplayHolds, syncSourceEdgeHold } from "./boundary-holds.js";
import { attachCreation, isLeafCreation } from "./creation-geometry.js";
import {
  creationExtent,
  heldCreation,
  reviewCreationScope,
} from "./creation-queries.js";
import { setCreationVisibility } from "./creation-visibility.js";
import type { ContainerNode } from "../types/document.js";
import type { RetainedImageFields } from "../types/media.js";
import type {
  BoundaryHoldHost,
  DisplayHoldRecord,
  SourceHoldRecord,
} from "./boundary-hold-state.js";
import type {
  CreationGeometryHost,
  CreationGeometryRead,
} from "./creation-geometry.js";
import type { CreationSourceRecord } from "./creation-source.js";

// A retired root can lack children in retained storage. Reconciliation reads
// the node identity and rebuilds children before passing it to attachment.
type ContentRoot<Node = CreationGeometryRead["nodes"][string]> =
  Node extends ContainerNode ? Omit<Node, "children"> : Node;

export type CreationContentRecord<Inverse extends NonNullable<unknown>> =
  CreationSourceRecord<unknown> &
    SourceHoldRecord &
    DisplayHoldRecord &
    (
      | {
          readonly active: true;
          readonly contentApplied: true;
          readonly contentInverse: null;
        }
      | { readonly contentApplied: boolean; readonly contentInverse: Inverse }
    );

export type CreationContentState<Inverse extends NonNullable<unknown>> = Omit<
  CreationGeometryRead,
  "nodes" | "creations"
> & {
  readonly nodes: Readonly<
    Record<
      string,
      CreationGeometryRead["nodes"][string] &
        Pick<RetainedImageFields, "imageSizeOwner">
    >
  >;
  readonly creations: Readonly<Record<string, CreationContentRecord<Inverse>>>;
};

export type CreationContentHost<Inverse extends NonNullable<unknown>> =
  CreationGeometryHost & {
    readonly action: string;
    readonly holdHost: () => BoundaryHoldHost;
    // The dispatcher interprets the opaque inverse and supplies its replacement.
    readonly replayContent: (inverse: Inverse, action: string) => Inverse;
    write(field: "creations"): Record<string, CreationContentRecord<Inverse>>;
  };

export function currentCreation<Inverse extends NonNullable<unknown>>(
  state: Pick<CreationContentState<Inverse>, "creations">,
  id: string,
  fail: CreationGeometryHost["fail"],
): CreationContentRecord<Inverse> {
  const record = state.creations[id];
  if (!record) throw fail("Creation ownership changed");
  return record;
}

export function reconcileCreationContent<Inverse extends NonNullable<unknown>>(
  state: CreationContentState<Inverse>,
  id: string,
  host: CreationContentHost<NoInfer<Inverse>>,
): void {
  let record = currentCreation(state, id, host.fail);
  const desired = record.active || heldCreation(record);
  if (record.contentApplied === desired) return;
  // Removing a pasted attachment would erase an independently owned resize.
  if (
    !desired &&
    record.members.some((member) => state.nodes[member]?.imageSizeOwner)
  )
    throw host.fail(
      "Pasted image was resized; Undo cannot remove that contribution",
    );
  reviewCreationScope(state, record, host.fail);
  if (desired) {
    syncSourceEdgeHold(record, true, host.holdHost());
    syncDisplayHolds(
      currentCreation(state, id, host.fail),
      true,
      host.holdHost(),
    );
    record = currentCreation(state, id, host.fail);
    for (const member of record.members)
      setCreationVisibility(state, member, true, host);
    if (!isLeafCreation(record)) {
      const nodes = host.write("nodes");
      const root: ContentRoot | undefined = state.nodes[record.root];
      if (
        !root ||
        root.type === "paragraph" ||
        root.type === "code" ||
        root.type === "image" ||
        root.type === "text_field"
      )
        throw host.fail("Created content root is unavailable");
      nodes[record.root] = {
        ...root,
        children: creationExtent(state, record, host.fail).children,
      };
    }
    attachCreation(state, record, host);
  }
  const previousInverse = record.contentInverse;
  // A pending attached paste can take the no-op path while its text is inserted.
  if (previousInverse === null)
    throw host.fail("Creation content registration is incomplete");
  const inverse = host.replayContent(
    previousInverse,
    `${host.action}:content:${id}`,
  );
  const creations = host.write("creations");
  creations[id] = {
    ...currentCreation(state, id, host.fail),
    contentApplied: desired,
    contentInverse: inverse,
  };
}
