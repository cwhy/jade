// SPDX-License-Identifier: MPL-2.0
import { isNonEmpty } from "../collections/non-empty.js";
import type { NonEmpty } from "../types/content.js";
import type { BlockId } from "../types/text.js";
import type { SourceProjection, SourceWindow } from "../types/retained.js";

// These read capabilities describe retained source membership, not a full
// conversion record or permission to write its current presentation.
export interface ConversionOrigin {
  readonly scope: string | null;
  readonly sources: NonEmpty<BlockId>;
}
export interface OriginScopes {
  readonly scope?: string | null | undefined;
  readonly origins?:
    readonly Pick<ConversionOrigin, "scope">[] | null | undefined;
}
type OriginWindow = Pick<SourceWindow, "source">;
export interface ConversionProjection extends SourceProjection {
  readonly children: readonly BlockId[];
  readonly owner: ReadonlyMap<BlockId, BlockId>;
}
export type ProjectionReadPort<S> = (
  state: S,
  parent: string,
  scope: string | null,
) => ConversionProjection;

export function originScopes(entry: OriginScopes): string[] {
  const scopes = new Set<string>();
  if (entry.scope) scopes.add(entry.scope);
  for (const origin of entry.origins || [])
    if (origin.scope) scopes.add(origin.scope);
  return [...scopes];
}
export function projectConversionOrigins<S>(
  state: S,
  entry: OriginScopes & { readonly parent: string },
  project: ProjectionReadPort<S>,
): ConversionProjection {
  if (!entry.origins) return project(state, entry.parent, entry.scope || null);
  const direct = project(state, entry.parent, null);
  const scopes = new Map(
    originScopes(entry).map((id) => [id, project(state, entry.parent, id)]),
  );
  const owner = new Map(direct.owner),
    sources = new Map(direct.sources);
  for (const projection of scopes.values()) {
    for (const [id, value] of projection.owner) owner.set(id, value);
    for (const [id, value] of projection.sources) sources.set(id, value);
  }
  return {
    children: direct.children.flatMap((id) => scopes.get(id)?.children || [id]),
    owner,
    sources,
  };
}
export function subsetOrigins(
  origins: readonly ConversionOrigin[] | null | undefined,
  windows: readonly OriginWindow[],
): readonly ConversionOrigin[] | undefined {
  if (!origins) return undefined;
  const chosen = new Set(windows.map((extent) => extent.source));
  const result: ConversionOrigin[] = [];
  for (const origin of origins) {
    const sources = origin.sources.filter((id) => chosen.has(id));
    if (isNonEmpty(sources)) result.push({ scope: origin.scope, sources });
  }
  return result;
}

// Admission certifies only origins. Windows/parent are capabilities validated by
// the enclosing conversion admission; raw persisted origins must still be checked.
export function assertConversionOrigins<S>(
  state: S,
  parent: string,
  scope: unknown,
  origins: unknown,
  windows: readonly OriginWindow[],
  project: ProjectionReadPort<S>,
): asserts origins is NonEmpty<ConversionOrigin> {
  if (scope || !Array.isArray(origins) || !origins.length)
    throw Error("Invalid conversion origins");
  const scopes = new Set<string | null>(),
    sources = new Set<string>();
  const entries: readonly unknown[] = origins;
  for (const origin of entries) {
    if (!origin || typeof origin !== "object")
      throw Error("Invalid conversion origin");
    const keys = Object.keys(origin);
    if (
      keys.length !== 2 ||
      !keys.every((key) => key === "scope" || key === "sources") ||
      !("scope" in origin) ||
      !(origin.scope === null || typeof origin.scope === "string") ||
      scopes.has(origin.scope) ||
      !("sources" in origin) ||
      !Array.isArray(origin.sources) ||
      !origin.sources.length
    )
      throw Error("Invalid conversion origin");
    scopes.add(origin.scope);
    const projection = project(state, parent, origin.scope || null);
    const owners: ReadonlyMap<string, BlockId> = projection.owner;
    const ids: readonly unknown[] = origin.sources;
    for (const id of ids) {
      if (typeof id !== "string" || sources.has(id) || !owners.has(id))
        throw Error("Conversion origin left its container");
      sources.add(id);
    }
  }
  const expected: ReadonlySet<string> = new Set(
    windows.map((extent) => extent.source),
  );
  if (
    expected.size !== sources.size ||
    [...expected].some((id) => !sources.has(id))
  )
    throw Error("Conversion origins must cover source windows exactly");
}
