// SPDX-License-Identifier: MPL-2.0
import type { BlockId, ReplicaId } from "../packages/document-core/src/types/text.js";
import type { HomePosition, ItemPosition, ContainerSlot } from "../packages/document-core/src/model/container-placement-state.js";
import type { JoinedSourceState } from "../packages/document-core/src/model/retained-source-spans.js";
import {retainedSourceSpans} from "../packages/document-core/src/model/retained-source-spans.js";
declare const block: BlockId, replica: ReplicaId, state: JoinedSourceState;
// @ts-expect-error A container gap cannot also name a neighbor target.
const ambiguous: HomePosition = {gap: "start", target: block, side: "before"};
// @ts-expect-error A position inside an item must identify its owning item.
const ownerless: ItemPosition = {target: block, side: "after"};
// @ts-expect-error A stationary list slot always retains its original item witness.
const missing: ContainerSlot = {previous: null, next: null};
const spans = retainedSourceSpans(state, {sources: new Map([[block,[block]]])});
// @ts-expect-error Projection membership uses block identities, not replica identities.
retainedSourceSpans(state, {sources: new Map([[replica,[block]]])});
// @ts-expect-error A read-side source map is not a mutable document registry.
spans.set(block,{block,from:0,to:1});
void [ambiguous, ownerless, missing];
