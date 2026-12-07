// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
import type { SourceEdge } from "./source-edge-query.js";
import type {
  HoldBoundary,
  BoundaryHoldActive,
} from "./boundary-retention-state.js";
export type RetainedBoundaryHold =
  | { readonly active: true; readonly inverse: BoundaryHoldActive<false> }
  | { readonly active: false; readonly inverse: BoundaryHoldActive<true> };
export interface ExecuteBoundaryHold {
  (intent: HoldBoundary, action: string): BoundaryHoldActive<false>;
  (intent: BoundaryHoldActive<false>, action: string): BoundaryHoldActive<true>;
  (intent: BoundaryHoldActive<true>, action: string): BoundaryHoldActive<false>;
}
export type DisplayNeighbor = "previous" | "next";
export type DisplayBoundaryHolds = Readonly<
  Partial<Record<DisplayNeighbor, RetainedBoundaryHold>>
>;
export type CreationHoldPatch =
  | {
      readonly boundaryHold: RetainedBoundaryHold;
      readonly displayHolds?: never;
    }
  | {
      readonly displayHolds: DisplayBoundaryHolds;
      readonly boundaryHold?: never;
    };
export interface BoundaryHoldHost {
  readonly action: string;
  readonly execute: ExecuteBoundaryHold;
  updateCreation(id: string, patch: CreationHoldPatch): void;
}
export interface SourceHoldRecord {
  readonly id: string;
  readonly boundaryHold?: RetainedBoundaryHold | null;
}
export interface DisplayHoldRecord {
  readonly id: string;
  readonly displayHolds?: DisplayBoundaryHolds | null;
}
// This read capability only exposes the source fences held by an observed gap.
// Display position/movement validation is a separate contract.
export type DisplayHoldSlot = Readonly<
  Record<DisplayNeighbor, { readonly edge?: SourceEdge | null } | null>
>;
export interface SourceHoldAdmission {
  readonly id: string;
  readonly boundary?: {
    readonly sourceEdge?: unknown;
    readonly anchor?: BlockId;
  };
  readonly boundaryHold?: unknown;
}
