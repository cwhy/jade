// SPDX-License-Identifier: MPL-2.0
import { promoteFlowFamily } from "../packages/document-core/src/model/flow-promotion.js";
import type { FlowRegionHost } from "../packages/document-core/src/model/flow-regions.js";
import type { DocumentTopology } from "../packages/document-core/src/types/document.js";
import type { BlockId } from "../packages/document-core/src/types/text.js";

declare const block: BlockId;
declare const state: DocumentTopology;
declare const host: Pick<FlowRegionHost, "fail">;

const original = {
  id: "legacy-family",
  source: block,
  order: ["cut", "home"],
  layout: { blocks: [block], home: 1, oldLayout: true },
  cuts: { cut: { id: "cut", block, active: false, marker: "legacy-marker" } },
  extra: { ownership: "retained" },
} as const;
const promoted = promoteFlowFamily(state, original, () => block, host);
const kind: "flow" = promoted.kind;
const ownership: "retained" = promoted.extra.ownership;
const marker: "legacy-marker" = promoted.cuts.cut.marker;
const pin = promoted.homePins[0];
const wrapper: BlockId | undefined = pin?.wrappers?.cut;
// @ts-expect-error A prepared layout can discard old ordinary-list fields.
promoted.layout.oldLayout;
// @ts-expect-error Scope is resolved lazily for non-flow families.
promoteFlowFamily(state, original, block, host);
void [kind, ownership, marker, wrapper];
