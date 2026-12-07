// SPDX-License-Identifier: MPL-2.0
import type { NonEmpty } from "../types/content.js";
import type { BlockId } from "../types/text.js";
import type { Contribution } from "../types/contribution.js";
// A read/write capability for boundary ownership, not the complete partition layout.
export type RetainedBoundaryCut = {
  readonly id: string;
  readonly block: BlockId;
  readonly wrapper?: BlockId;
  readonly active: boolean;
} & (
  | { readonly ownerActive?: never; readonly holds?: never }
  | { readonly ownerActive: boolean; readonly holds: NonEmpty<Contribution> }
);
export interface RetainedBoundaryFamily {
  readonly id: string;
  // Only prose/flow have special handling here; legacy kind values are retained.
  readonly kind?: string;
  readonly cuts: Readonly<Record<string, RetainedBoundaryCut>>;
}
export interface BoundaryRetentionState {
  readonly listFamilies: Readonly<Record<string, RetainedBoundaryFamily>>;
}
export interface BoundaryActive {
  readonly kind: "listBoundaryActive";
  readonly family: string;
  readonly boundary: string;
  readonly active: boolean;
}
export interface HoldBoundary {
  readonly kind: "listHold";
  readonly family: string;
  readonly boundary: string;
}
export interface BoundaryHoldActive<A extends boolean = boolean> {
  readonly kind: "listHoldActive";
  readonly family: string;
  readonly boundary: string;
  readonly target: string;
  readonly active: A;
}
export interface BoundaryRetentionHost {
  write(key: "listFamilies"): Record<string, RetainedBoundaryFamily>;
  fail(message: string): Error;
}
export type ProjectBoundary = (intent: BoundaryActive) => BoundaryActive;
