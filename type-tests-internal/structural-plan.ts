// SPDX-License-Identifier: MPL-2.0
import {structuralPlan} from "../packages/document-core/src/model/structural-plan.js";
import type {NodeMap} from "../packages/document-core/src/types/document.js";
import type {BlockId,ReplicaId} from "../packages/document-core/src/types/text.js";
import type {CreatedItemMove} from "../packages/document-core/src/model/item-placement.js";
declare const nodes:NodeMap,block:BlockId,replica:ReplicaId;
const plan=structuralPlan({nodes},"action",Error,{offset:2});
// @ts-expect-error Wrapping requires at least one block.
plan.wrap([],"ordered_list");
// @ts-expect-error Structural placement cannot use replica identities.
plan.place(replica,block);
// @ts-expect-error Only the builder can append its ordered commands.
plan.intents.push({kind:"treeUnwrap",node:block,expected:null});
// @ts-expect-error A semantic move requires an explicit boolean direction.
const wrong:CreatedItemMove={kind:"creationItemMove",root:block,creation:"birth",basis:null,outdent:"yes"};
void wrong;
