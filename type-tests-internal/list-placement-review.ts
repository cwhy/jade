// SPDX-License-Identifier: MPL-2.0
import {
  reviewListBoundaryPlacement,
  reviewProseBoundaryPlacement,
} from "../packages/document-core/src/model/list-placement-review.js";
import type { ListPlacementFamily } from "../packages/document-core/src/model/list-placement-review.js";
declare const family: ListPlacementFamily;
// @ts-expect-error A placement reviewer cannot reorder the retained family.
family.layout.blocks.reverse();
declare const host: Parameters<typeof reviewListBoundaryPlacement>[2];
// @ts-expect-error Review has no mutation port.
host.write("nodes");
declare const proseHost: Parameters<typeof reviewProseBoundaryPlacement>[4];
// @ts-expect-error Legacy scoped-body inspection exposes only a boolean result.
proseHost.scopedBody(family.homeItem).kind;

import { creationProseContainer } from "../packages/document-core/src/model/creation-queries.js";
import type { CreationQueryState } from "../packages/document-core/src/model/creation-query-state.js";
import type { DocumentTopologyNode } from "../packages/document-core/src/types/document.js";
declare const state: CreationQueryState;
declare const candidate: DocumentTopologyNode;
// Failing a lineage query does not rule out a list item of another lineage.
if (!creationProseContainer(state, family.homeItem, candidate)) {
  if (candidate.type === "list_item") {
    const id: typeof family.homeItem = candidate.id;
    void id;
  }
}
