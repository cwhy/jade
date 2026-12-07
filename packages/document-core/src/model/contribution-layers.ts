// SPDX-License-Identifier: MPL-2.0
import type { Contribution } from "../types/list-presentation.js";
export type LayerChange<L extends Contribution> =
  | { readonly kind: "add"; readonly layer: L }
  | {
      readonly kind: "toggle";
      readonly target: string;
      readonly active: boolean;
    };
// Shared ownership bookkeeping; callers retain their own admission and visibility rules.
export function changeLayers<L extends Contribution>(
  layers: readonly L[],
  change: LayerChange<L>,
  fail: (message: string) => Error,
  messages: { readonly reused: string; readonly changed: string },
): L[] {
  if (change.kind === "add") {
    if (layers.some((l) => l.id === change.layer.id))
      throw fail(messages.reused);
    return [...layers, change.layer];
  }
  const layer = layers.find((l) => l.id === change.target);
  if (
    !layer ||
    typeof change.active !== "boolean" ||
    layer.active === change.active
  )
    throw fail(messages.changed);
  return layers.map((l) =>
    l.id === change.target ? { ...l, active: change.active } : l,
  );
}
