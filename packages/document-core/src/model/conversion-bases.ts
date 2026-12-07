// SPDX-License-Identifier: MPL-2.0
import { originScopes } from "./conversion-origin-plan.js";
import type { ConversionSource } from "./conversion-content.js";
import type { Contribution } from "../types/contribution.js";
import type { BlockId } from "../types/text.js";

// Retained read capability. Authored-command shape validation separately enforces
// exclusive single/shared bases, uniqueness and minimum shared-basis length.
export interface ConversionBasisRead {
  readonly basis?: string | undefined;
  readonly bases?: readonly string[] | undefined;
}
export interface OriginalConversionClaim
  extends ConversionSource, ConversionBasisRead {
  readonly id: string;
  readonly listGroup?: string | undefined;
}
export interface ConversionOwnerPort<S, C extends OriginalConversionClaim> {
  ledger(state: S): readonly C[];
  members(state: S, root: C): readonly BlockId[];
  directOwners(state: S, parent: BlockId): ReadonlyMap<BlockId, BlockId>;
  fail(message: string): never;
}
export function conversionBasisIds(
  entry: ConversionBasisRead,
): readonly string[] {
  return entry.bases || (entry.basis ? [entry.basis] : []);
}
export function conversionHasBasis(entry: ConversionBasisRead): boolean {
  return conversionBasisIds(entry).length > 0;
}
export function lookupConversionBases<C extends { readonly id: string }>(
  entries: readonly C[],
  ids: readonly string[],
): readonly (C | undefined)[] {
  // Preserve the prior first-match semantics, even before duplicate-ledger
  // validation, and retain unknown references for the enclosing admission error.
  const byId = new Map<string, C>();
  for (const entry of entries)
    if (!byId.has(entry.id)) byId.set(entry.id, entry);
  return ids.map((id) => byId.get(id));
}
export function validateConversionOwners<S, C extends OriginalConversionClaim>(
  state: S,
  input: ConversionSource & ConversionBasisRead,
  ids: readonly BlockId[],
  host: ConversionOwnerPort<S, C>,
): void {
  const references = conversionBasisIds(input);
  if (references.length) {
    const roots = lookupConversionBases(host.ledger(state), references),
      scopes = new Set(originScopes(input)),
      checked: C[] = [];
    for (const root of roots) {
      if (
        !root?.scope ||
        conversionHasBasis(root) ||
        root.parent !== input.parent ||
        !scopes.has(root.scope) ||
        !root.listGroup
      )
        host.fail("Unknown scoped conversion basis");
      checked.push(root);
    }
    const ownerCounts = new Map<BlockId, number>();
    for (const root of checked)
      for (const id of new Set(host.members(state, root)))
        ownerCounts.set(id, (ownerCounts.get(id) || 0) + 1);
    let direct: ReadonlyMap<BlockId, BlockId> | undefined;
    for (const id of ids) {
      const expected =
        input.origins &&
        (direct ??= host.directOwners(state, input.parent)).has(id)
          ? 0
          : 1;
      if ((ownerCounts.get(id) || 0) !== expected)
        host.fail("Conversion needs exactly one original owner per source");
    }
  }
  if (input.origins && originScopes(input).length && !references.length)
    host.fail("Cross-origin style requires original conversion owners");
}

// Eligibility is a boolean query, not proof of an original group's full grammar.
export interface RetainedListClaim
  extends ConversionBasisRead, Pick<Contribution, "active"> {
  readonly parent: string;
  readonly scope?: string | null | undefined;
  readonly listGroup?: string | undefined;
}
export interface RetainedListState {
  readonly nodes: Readonly<
    Record<
      string,
      | { readonly live: boolean; readonly children?: readonly string[] }
      | undefined
    >
  >;
}
export function retainsOriginalList(
  state: RetainedListState,
  entry: RetainedListClaim,
  held: (group: string | undefined) => boolean,
): boolean {
  if (
    !(entry.active || held(entry.listGroup)) ||
    !entry.scope ||
    conversionHasBasis(entry)
  )
    return false;
  if (!state.nodes[entry.scope]?.live) return false;
  const parent = state.nodes[entry.parent];
  return !!(parent?.live && parent.children?.includes(entry.scope));
}
// The requesting projection and stored original may carry different metadata.
export function originalConversionBases<
  E extends ConversionBasisRead & { readonly id: string },
  C extends { readonly id: string },
>(entry: E, read: () => readonly C[]): readonly (E | C | undefined)[] {
  const ids = conversionBasisIds(entry);
  return ids.length ? lookupConversionBases(read(), ids) : [entry];
}
