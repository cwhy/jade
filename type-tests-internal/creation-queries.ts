// SPDX-License-Identifier: MPL-2.0
import type {
  CreationQueryState,
  CreationExtentRecord,
  WrapperRestoration,
} from "../packages/document-core/src/model/creation-query-state.js";
import type {
  BlockId,
  ReplicaId,
} from "../packages/document-core/src/types/text.js";
import {
  creationExtent,
  restoreCreatedWrapper,
  creationProseParent,
} from "../packages/document-core/src/model/creation-queries.js";
import type { DocumentTopologyNode } from "../packages/document-core/src/types/document.js";
declare const state: CreationQueryState,
  record: CreationExtentRecord,
  block: BlockId,
  replica: ReplicaId,
  owner: DocumentTopologyNode;
const extent = creationExtent(state, record, Error);
// @ts-expect-error Read-side lineage cannot mutate retained membership.
extent.members.push(block);
// @ts-expect-error Extent members are block identities rather than replica IDs.
creationExtent(state, { ...record, members: [replica] }, Error);
restoreCreatedWrapper(
  state,
  // @ts-expect-error This operation accepts only wrap restoration, not generic commands.
  { kind: "treeUnwrap", node: block, expected: null },
  [],
  Error,
);
declare const wrap: WrapperRestoration;
restoreCreatedWrapper(state, wrap, [record.id], Error);
const proseOwner = creationProseParent(
  state,
  { source: block, layout: { blocks: [block] } },
  () => owner,
);
if (proseOwner) {
  const container: "doc" | "cell" | "list_item" = proseOwner.type;
  // @ts-expect-error A certified prose owner cannot be an image.
  const image: "image" = proseOwner.type;
  void [container, image];
}
