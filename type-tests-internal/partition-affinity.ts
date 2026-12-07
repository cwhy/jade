// SPDX-License-Identifier: MPL-2.0
import { rewritePartitionSiblings } from "../packages/document-core/src/model/partition-siblings.js";
import { listGapAffinityReader } from "../packages/document-core/src/model/list-affinity.js";
import type { ListAffinityRead } from "../packages/document-core/src/model/list-affinity.js";
import type { BlockId } from "../packages/document-core/src/types/text.js";
declare const state: ListAffinityRead;
declare const block: BlockId;
const affinity = listGapAffinityReader(state)(block, 0);
// @ts-expect-error Captured affinity cannot mutate retained authored sides.
if (affinity.listAffinity) affinity.listAffinity["cut"] = "left";
const children = rewritePartitionSiblings(
  [block],
  [block],
  [block],
  (message) => Error(message),
);
// @ts-expect-error Publication results are readonly, not mutable topology.
children.push(block);
// @ts-expect-error Raw strings are not admitted block identities.
listGapAffinityReader(state)("raw", 0);
