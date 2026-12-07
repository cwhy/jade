// SPDX-License-Identifier: MPL-2.0
import {
  creationRecords,
  reviewCreationOwnership,
} from "../packages/document-core/src/model/creation-validation.js";
import type {
  CreationOwnershipRead,
  CreationOwnershipReview,
} from "../packages/document-core/src/model/creation-validation.js";
import type { CreationQueryState } from "../packages/document-core/src/model/creation-query-state.js";

declare const input: unknown, state: CreationOwnershipRead;
const records = creationRecords(input);
const review: CreationOwnershipReview<CreationOwnershipRead> = {
  sourceEdge: (state, record) => {
    // @ts-expect-error A semantic review only reads the stored ownership fields.
    record.active = true;
    // @ts-expect-error Stored inverses require their own inspection.
    record.sourceInverse.intents;
    // @ts-expect-error Semantic review cannot replace nodes.
    state.nodes["root"] = { type: "paragraph", live: true };
  },
  display: () => {},
  container: () => {},
};
reviewCreationOwnership(state, records, review);
const { sourceEdge, display, container } = review;
// @ts-expect-error Source-edge review is required.
reviewCreationOwnership(state, records, { display, container });
// @ts-expect-error Display review is required.
reviewCreationOwnership(state, records, { sourceEdge, container });
// @ts-expect-error Container review is required.
reviewCreationOwnership(state, records, { sourceEdge, display });
// @ts-expect-error The dictionary is readonly.
records["birth"] = {};
// @ts-expect-error Ownership review leaves complete stored creation records untyped.
const extents: CreationQueryState["creations"] = records;
void extents;
