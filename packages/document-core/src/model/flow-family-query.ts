// SPDX-License-Identifier: MPL-2.0
import type {
  CreationFamily,
  CreationQueryState,
} from "./creation-query-state.js";
import { creationProseParent } from "./creation-queries.js";
import type { BoundaryActive } from "./boundary-retention-state.js";
import type { ListEnterCommand } from "./list-command-plan.js";
import type { BlockId } from "../types/text.js";
import type { StableGap, TextPoint } from "../types/selection.js";
import type { DocumentTopologyNode } from "../types/document.js";
export type PartitionCommand =
  | BoundaryActive
  | ListEnterCommand
  | {
      readonly kind: "logicalEnter";
      readonly at: StableGap;
      readonly conversion: string;
    }
  | { readonly kind: "proseEnter"; readonly at: StableGap };
interface FlowQueryFamily extends CreationFamily {
  readonly parent?: BlockId;
}
export interface FlowQueryState extends CreationQueryState {
  readonly listFamilies: Readonly<Record<string, FlowQueryFamily>>;
}
type Resolve = (gap: StableGap) => TextPoint;
// This lookup includes mixed-container flow families. Source-only queries exclude
// them intentionally, so they cannot substitute for partition routing.
export function familyForBoundary<F extends Pick<CreationFamily, "layout">>(
  state: { readonly listFamilies: Readonly<Record<string, F>> },
  intent: PartitionCommand,
  resolve: Resolve,
): F | undefined {
  if (intent.kind === "listBoundaryActive")
    return state.listFamilies[intent.family];
  const families = Object.values(state.listFamilies);
  if (!families.length) return undefined;
  const block = resolve(intent.at).block;
  return families.find((f) => f.layout.blocks.includes(block));
}
export function needsFlow(
  state: FlowQueryState,
  intent: PartitionCommand,
  parent: (id: BlockId) => DocumentTopologyNode | null | undefined,
  resolve: Resolve,
): boolean {
  const family = familyForBoundary(state, intent, resolve);
  return (
    family?.kind === "flow" ||
    (family?.kind === "prose" &&
      (intent.kind === "listEnter" ||
        (!creationProseParent(state, family, parent) &&
          family.layout.blocks.some((id) => parent(id)?.id !== family.parent))))
  );
}
