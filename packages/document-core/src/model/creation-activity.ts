// SPDX-License-Identifier: MPL-2.0
import { heldCreation } from "./creation-queries.js";
import type { CreationActive } from "../types/creation.js";
export interface CreationActivityRecord {
  readonly id: string;
  readonly active: boolean;
  readonly holds: Readonly<Record<string, boolean>>;
}
export interface CreationActivityHost<R extends CreationActivityRecord> {
  fail(message: string): Error;
  reviewPlacement(record: R): void;
  reviewScope(record: R): void;
  setActive(record: R, active: boolean): void;
  reconcileContent(id: string, action: string): void;
  reconcileSource(id: string, action: string): void;
}
// Activation orchestration owns only creator activity. Content/source inverses
// remain behind lifecycle ports; an independent hold cannot retain a source cut.
export function executeCreationActivity<R extends CreationActivityRecord>(
  state: { readonly creations: Readonly<Record<string, R>> },
  intent: CreationActive,
  action: string,
  host: CreationActivityHost<R>,
): CreationActive {
  const record = state.creations[intent.creation];
  if (!record || record.active === intent.active)
    throw host.fail("Creation ownership changed");
  if (!heldCreation(record)) host.reviewPlacement(record);
  host.reviewScope(record);
  host.setActive(record, intent.active);
  // Restore content before a source inverse can repartition it. Deactivation
  // releases the source before erasing content. Keep the same operation identity.
  if (intent.active) host.reconcileContent(record.id, action);
  host.reconcileSource(record.id, action);
  if (!intent.active) host.reconcileContent(record.id, action);
  return { ...intent, active: !intent.active };
}
