// SPDX-License-Identifier: MPL-2.0
// Accepted contributions retain their identity through independent Undo/Redo.
export interface Contribution {
  readonly id: string;
  readonly active: boolean;
}

export interface ContributionToggle<K extends string = string> {
  readonly kind: K;
  readonly target: string;
  readonly active: boolean;
}
// Restore the owning contribution before releasing child effects during Undo.
export type ContributionInverse<A extends ContributionToggle, I> =
  | A
  | {
      readonly kind: "batch";
      readonly intents: readonly [A, ...I[]];
    };
