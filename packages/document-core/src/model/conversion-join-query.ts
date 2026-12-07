// SPDX-License-Identifier: MPL-2.0
import { originScopes } from "./conversion-origin-plan.js";
import type { ConversionSource } from "./conversion-content.js";
import type { BlockId } from "../types/text.js";
export interface JoinConversionClaim extends ConversionSource {
  readonly id: string;
  readonly active: boolean;
  readonly target: "code" | "paragraph";
}
export interface ConversionJoinState {
  readonly nodes: Readonly<
    Record<string, { readonly type: string } | undefined>
  >;
}
export interface ConversionJoinPort<S, C extends JoinConversionClaim> {
  ledger(state: S): readonly C[];
  retired(state: S, entry: C): boolean;
  projection(
    state: S,
    parent: BlockId,
  ): { readonly owner: ReadonlyMap<BlockId, BlockId> };
  scopedProjection(
    state: S,
    parent: BlockId,
    scope: string,
  ): { readonly owner: ReadonlyMap<BlockId, BlockId> };
  members(state: S, entry: C): readonly BlockId[];
  family(state: S, block: BlockId): { readonly source: BlockId } | undefined;
}
// This is a compatibility query over retained contributions, not permission to
// join or mutate them. Source ordering and independent style ownership survive.
export function conversionStylesJoin<
  S extends ConversionJoinState,
  C extends JoinConversionClaim,
>(
  state: S,
  left: BlockId,
  right: BlockId,
  host: ConversionJoinPort<S, C>,
): boolean {
  const entries = host
    .ledger(state)
    .filter((e) => e.active && !host.retired(state, e));
  const sourceOwners = new Map<BlockId, BlockId>([
    [left, left],
    [right, right],
  ]);
  const parents = new Map<BlockId, Set<string>>();
  for (const entry of entries) {
    let scopes = parents.get(entry.parent);
    if (!scopes) {
      scopes = new Set();
      parents.set(entry.parent, scopes);
    }
    for (const scope of originScopes(entry)) scopes.add(scope);
  }
  for (const [parent, scopes] of parents) {
    for (const [id, owner] of host.projection(state, parent).owner)
      sourceOwners.set(id, owner);
    for (const scope of scopes)
      for (const [id, owner] of host.scopedProjection(state, parent, scope)
        .owner)
        sourceOwners.set(id, owner);
  }
  // Later retained contributions win, exactly as the prior findLast scan. Store
  // only the fields this query reads, without cloning whole contribution records.
  const winners = new Map<BlockId, Pick<C, "id" | "target">>();
  for (const entry of entries)
    for (const id of host.members(state, entry)) winners.set(id, entry);
  const styles = [...sourceOwners]
    .filter(([, owner]) => owner === left || owner === right)
    .map(([id]) => {
      const winner = winners.get(id),
        type = state.nodes[id]?.type;
      return {
        type: winner?.target || type,
        owner:
          winner?.id ||
          (type === "code" ? host.family(state, id)?.source || id : null),
      };
    });
  const first = styles[0];
  if (!first) throw Error("Display join has no source styles");
  return (
    styles.every((style) => style.type === first.type) &&
    (first.type !== "code" ||
      styles.every((style) => style.owner === first.owner))
  );
}
