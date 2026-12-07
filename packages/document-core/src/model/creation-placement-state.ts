// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
import type { StructuralCommandBatch, TreeInverse } from "../types/commands.js";
import type { StableGap, TextPoint } from "../types/selection.js";
import type {
  CreatedParagraphExit,
  ParagraphExitState,
} from "./paragraph-exit-state.js";
import type { CreatedItemMove } from "./item-placement.js";
import type {
  CreationContentRecord,
  CreationContentState,
} from "./creation-content.js";
import type {
  BoundaryActive,
  HoldBoundary,
  BoundaryHoldActive,
} from "./boundary-retention-state.js";
export type PlacementInverse =
  | TreeInverse
  | {
      readonly kind: "batch";
      readonly intents: readonly PlacementInverse[];
    };
interface PlacementRecordBase {
  readonly id: string;
  readonly creations: readonly [string];
  readonly acceptedAt: number;
  readonly active: boolean;
  readonly projected: boolean;
  readonly predecessor: string | null;
  readonly inverse: PlacementInverse;
}
export type CreationPlacementDetails =
  | {
      readonly intent: CreatedParagraphExit;
      readonly destination: BlockId;
      readonly boundaryInverse: BoundaryHoldActive | null;
    }
  | {
      readonly intent: CreatedItemMove;
      readonly destination?: never;
      readonly boundaryInverse?: never;
    };
export type CreationPlacementRecord = PlacementRecordBase &
  CreationPlacementDetails;
export interface CreationPlacementRegistry<P = CreationPlacementRecord> {
  readonly creationPlacements: Readonly<Record<string, P>>;
}
export interface CreationProjectionState
  extends ParagraphExitState, CreationPlacementRegistry {
  readonly creationPlacements: CreationPlacementRegistry["creationPlacements"];
}
export interface PlacementSubject {
  readonly creations: readonly [string];
  readonly intent?:
    | { readonly kind: "creationParagraphExit"; readonly root: string }
    | { readonly kind: "creationItemMove" };
}
export type PlacementPathRecord = Pick<
  PlacementRecordBase,
  "id" | "acceptedAt" | "active" | "predecessor"
> &
  PlacementSubject;
export type PlacementOverride = { readonly basis: string | null } & (
  | { readonly subject: string; readonly creation?: string }
  | { readonly subject?: never; readonly creation: string }
);
export interface CreationProjectionHost {
  fail(message: string): Error;
  execute(
    intent: StructuralCommandBatch | PlacementInverse,
    action: string,
  ): PlacementInverse;
  write(key: "creationPlacements"): Record<string, CreationPlacementRecord>;
}
export type PlacementBoundaryIntent =
  | {
      readonly kind: "listEnter";
      readonly at: StableGap;
      readonly family?: never;
    }
  | ((BoundaryActive | HoldBoundary | BoundaryHoldActive) & {
      readonly at?: never;
    });
export type ResolvePlacementGap = (gap: StableGap) => TextPoint;

export type CreationPlacementIntent = CreatedItemMove | CreatedParagraphExit;
export interface CreationPlacementActive {
  readonly kind: "creationPlacementActive";
  readonly placement: string;
  readonly active: boolean;
}
export interface PreparedPlacement {
  readonly id: string;
  readonly intent: CreationPlacementIntent;
  readonly creations: readonly [string];
  readonly boundaryInverse: BoundaryHoldActive | null;
}
export interface CreationPlacementState<
  ContentInverse extends NonNullable<unknown> = NonNullable<unknown>,
> extends CreationProjectionState {
  readonly creations: CreationContentState<ContentInverse>["creations"];
  readonly revision: number;
}
export type CreationPlacementHost<
  ContentInverse extends NonNullable<unknown> = NonNullable<unknown>,
> = CreationProjectionHost & {
  readonly execute: (
    intent: HoldBoundary | BoundaryHoldActive,
    action: string,
  ) => BoundaryHoldActive;
  readonly write: (
    key: "creations",
  ) => Record<string, CreationContentRecord<ContentInverse>>;
  reconcileCreation(creation: string, action: string): void;
};
