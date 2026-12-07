// SPDX-License-Identifier: MPL-2.0
import { deriveFlowRegions } from "./flow-regions.js";
import { treeParent } from "./tree.js";
import type { DocumentTopology } from "../types/document.js";
import type { BlockId } from "../types/text.js";
import type { FlowRegionDraft, FlowRegionHost } from "./flow-regions.js";
import type { DeepReadonly } from "./immutable.js";

// The caller supplies a family's retained fields from its working state.
// Promotion needs no knowledge of its other stored metadata.
export type FlowPromotionSource = DeepReadonly<FlowRegionDraft> & {
  readonly id: string;
  readonly homeItem?: BlockId | undefined;
  readonly parent?: BlockId | undefined;
  readonly layout: { readonly home?: number };
};

type PromotedCuts<Family extends FlowPromotionSource> =
  FlowRegionDraft["cuts"] & {
    [Key in keyof Family["cuts"]]: Omit<
      Family["cuts"][Key],
      "wrapper" | "region"
    > &
      Pick<FlowRegionDraft["cuts"][string], "wrapper" | "region">;
  };

type PromotionDraft<Family extends FlowPromotionSource> = Omit<
  Family,
  "kind" | "parent" | "order" | "layout" | "cuts" | "homePins" | "regions"
> &
  Omit<FlowRegionDraft, "order" | "layout" | "cuts"> & {
    readonly homeItem?: BlockId | undefined;
    parent?: BlockId | undefined;
    order: readonly string[];
    layout:
      | Family["layout"]
      | {
          readonly blocks: Family["layout"]["blocks"];
          readonly home: 0;
        };
    readonly cuts: PromotedCuts<Family>;
  };

// Untouched field types describe JSON-shaped retained records. An extra field
// that shares an object with a cut or pin observes mutations to that object.
export type PromotedFlowFamily<Family extends FlowPromotionSource> =
  PromotionDraft<Family> & ReturnType<typeof deriveFlowRegions>;

export function promoteFlowFamily<Family extends FlowPromotionSource>(
  state: DocumentTopology,
  original: Family,
  scope: () => BlockId,
  host: Pick<FlowRegionHost, "fail">,
): PromotedFlowFamily<Family> {
  // The structured clone is writable even when the caller supplied a sealed record.
  const family = structuredClone(original) as PromotionDraft<Family>;
  if (family.kind !== "flow") {
    family.homePins = [
      {
        item: family.homeItem,
        before: family.order.slice(0, family.order.indexOf("home")),
        after: family.order.slice(family.order.indexOf("home") + 1),
        wrappers: Object.fromEntries(
          Object.values(family.cuts).map((cut) => [cut.id, cut.wrapper]),
        ),
      },
    ];
    family.order = ["home", ...family.order.filter((id) => id !== "home")];
    family.layout = { blocks: family.layout.blocks, home: 0 };
    family.parent = scope();
  }
  deriveFlowRegions(state, family, {
    parent: (id) => treeParent(state, id),
    fail: host.fail,
  });
  // Derivation sets kind, regions and home pins on this same clone before returning.
  return family as PromotedFlowFamily<Family>;
}
