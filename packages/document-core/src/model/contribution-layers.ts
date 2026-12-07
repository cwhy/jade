// SPDX-License-Identifier: MPL-2.0
import type { Contribution } from "../types/contribution.js";
import type { NonEmpty } from "../types/content.js";
export type LayerChange<L extends Contribution> =
  | { readonly kind: "add"; readonly layer: L }
  | {
      readonly kind: "toggle";
      readonly target: string;
      readonly active: boolean;
    };
// Activation may change even when callers pass a literal active=true layer.
// Distribute over variants so unrelated property/value relationships survive.
export type ChangedContribution<L extends Contribution> = L extends Contribution
  ? Omit<L, "active"> & Contribution
  : never;
interface LayerMessages {
  readonly reused: string;
  readonly changed: string;
}
// The overload preserves each caller's metadata variants; the implementation
// only reads identity/activity and carries every other field through unchanged.
export function changeLayers<L extends Contribution>(
  layers: readonly L[],
  change: LayerChange<L>,
  fail: (message: string) => Error,
  messages: LayerMessages,
): NonEmpty<ChangedContribution<L>>;
export function changeLayers(
  layers: readonly Contribution[],
  change: LayerChange<Contribution>,
  fail: (message: string) => Error,
  messages: LayerMessages,
): NonEmpty<Contribution> {
  let next: readonly Contribution[];
  if (change.kind === "add") {
    if (layers.some((l) => l.id === change.layer.id))
      throw fail(messages.reused);
    next = [...layers, change.layer];
  } else {
    const layer = layers.find((l) => l.id === change.target);
    if (
      !layer ||
      typeof change.active !== "boolean" ||
      layer.active === change.active
    )
      throw fail(messages.changed);
    next = layers.map((l) =>
      l.id === change.target ? { ...l, active: change.active } : l,
    );
  }
  // Add appends one; toggle found an existing layer. Neither can return empty.
  return next as NonEmpty<Contribution>;
}
