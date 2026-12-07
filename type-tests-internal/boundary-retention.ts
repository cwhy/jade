// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../packages/document-core/src/types/text.js";
import type { RetainedBoundaryCut, BoundaryHoldActive, BoundaryRetentionHost } from "../packages/document-core/src/model/boundary-retention-state.js";
import {changeLayers} from "../packages/document-core/src/model/contribution-layers.js";
declare const block: BlockId, host: BoundaryRetentionHost;
// @ts-expect-error Ownership and retained contributions must be present together.
const incomplete: RetainedBoundaryCut = {id: "cut", block, active: true, ownerActive: true};
// @ts-expect-error A retained ownership ledger cannot have an empty hold history.
const empty: RetainedBoundaryCut = {id: "cut", block, active: true, ownerActive: true, holds: []};
// @ts-expect-error Undo must identify its own hold contribution.
const untargeted: BoundaryHoldActive = {kind: "listHoldActive", family: "f", boundary: "c", active: false};
// @ts-expect-error Ownership bookkeeping cannot mutate text replicas.
host.write("replicas");
const changed = changeLayers([{id: "a", active: true, value: "kept"} as const], {kind: "toggle", target: "a", active: false}, message=>Error(message), {reused:"duplicate",changed:"changed"});
const firstValue: "kept" = changed[0].value;
// @ts-expect-error A toggle cannot promise the input's literal active=true subtype.
const stillActive: true = changed[0].active;
void [incomplete, empty, untargeted, firstValue, stillActive];
// Generic metadata variants remain correlated after activity is widened.
type Variant = {id: string; active: true} & ({property: "count"; value: number} | {property: "label"; value: string});
declare const variants: readonly Variant[];
const variant = changeLayers(variants, {kind: "toggle", target: "a", active: false}, message=>Error(message), {reused:"duplicate",changed:"changed"})[0];
if (variant.property === "count") {
  const count: number = variant.value;
  void count;
}
import type { SourceEdge, SourceBoundaryState } from "../packages/document-core/src/model/source-edge-query.js";
import {resolveSourceEdge} from "../packages/document-core/src/model/source-edge-query.js";
declare const sourceState: SourceBoundaryState, edge: SourceEdge;
// @ts-expect-error An exterior fence explicitly uses cut=null rather than an omitted cut.
const incompleteFence: SourceEdge = {source: block};
// @ts-expect-error Structural sides are before/after, not text cursor affinity.
resolveSourceEdge(sourceState, edge, "left");
void incompleteFence;
