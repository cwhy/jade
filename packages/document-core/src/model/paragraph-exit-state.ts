// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
import type { NonEmpty } from "../types/content.js";
import type { TreeCommand, TreeInverse } from "../types/commands.js";
import type {
  RunStartCommand,
  RunStartActive,
} from "../types/list-presentation.js";
import type { ListPresentationNode } from "./list-presentation-state.js";
import type { CreationQueryState } from "./creation-query-state.js";
import type {
  HoldBoundary,
  BoundaryHoldActive,
} from "./boundary-retention-state.js";
export interface ParagraphExitState extends CreationQueryState {
  readonly nodes: Readonly<
    Record<string, ListPresentationNode & { readonly creation?: string }>
  >;
}
export interface CreatedParagraphExit {
  readonly kind: "creationParagraphExit";
  readonly root: BlockId;
  readonly creation: string;
  readonly basis: string | null;
}
export interface ContinuationExit {
  readonly kind: "continuationExit";
  readonly root: BlockId;
  readonly creation?: never;
  readonly basis?: never;
}
export interface ParagraphExitPlan {
  readonly kind: "batch";
  readonly intents: NonEmpty<TreeCommand>;
}
export interface StructuralExitInverse {
  readonly kind: "batch";
  readonly intents: readonly TreeInverse[];
}
export interface ContinuationExitInverse {
  readonly kind: "batch";
  readonly intents: NonEmpty<
    BoundaryHoldActive | StructuralExitInverse | RunStartActive
  >;
}
export interface ParagraphExitHost {
  fail(message: string): Error;
  execute(intent: HoldBoundary, action: string): BoundaryHoldActive;
  execute(intent: ParagraphExitPlan, action: string): StructuralExitInverse;
  execute(intent: RunStartCommand, action: string): RunStartActive;
}
