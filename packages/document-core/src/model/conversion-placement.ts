// SPDX-License-Identifier: MPL-2.0
// Stored claims keep their authored scope. Presentation follows captured whole
// items; moving an unselected descendant cannot redirect a conversion.
import { treeParent } from "./tree.js";
import type { BlockId } from "../types/text.js";
import type { DocumentTopologyNode } from "../types/document.js";
import type { SourceWindow } from "../types/retained.js";
import type { ConversionOrigin } from "./conversion-origin-plan.js";

export interface ConversionPlacementClaim {
  readonly id: string;
  readonly parent: BlockId;
  readonly scope?: BlockId;
  readonly origins?: readonly ConversionOrigin[];
  readonly basis?: string;
  readonly bases?: readonly string[];
  readonly listGroup?: string;
  readonly numbering?: readonly { readonly item: BlockId }[];
  readonly windows: readonly Pick<SourceWindow, "source">[];
}
export interface ConversionPlacementState<R extends ConversionPlacementClaim> {
  readonly root: BlockId;
  readonly nodes: Readonly<
    Record<
      string,
      DocumentTopologyNode & {
        readonly textConversions?: readonly R[];
      }
    >
  >;
}
// Keep unrelated metadata without claiming that relocated scope/origins retain
// the caller's narrower literal types. These are read projections, not writes.
export type PlacedConversion<R extends ConversionPlacementClaim> = Omit<
  R,
  "scope" | "origins"
> &
  Pick<ConversionPlacementClaim, "scope" | "origins">;
const isList = (node: DocumentTopologyNode | undefined) =>
  node?.type === "ordered_list" || node?.type === "bullet_list";

export function placedConversionLedger<R extends ConversionPlacementClaim>(
  state: ConversionPlacementState<R>,
): readonly PlacedConversion<R>[] {
  const rootNode = state.nodes[state.root];
  if (!rootNode) throw Error("Missing conversion root");
  const stored = rootNode.textConversions || [];
  const byId = new Map(stored.map((entry) => [entry.id, entry]));
  // First retained numbering record wins, including an empty one. Never retain
  // this index or the location cache beyond this synchronous read.
  const numbering = new Map<string | undefined, NonNullable<R["numbering"]>>();
  for (const entry of stored)
    if (entry.numbering && !numbering.has(entry.listGroup))
      numbering.set(entry.listGroup, entry.numbering);
  function findLocation(root: R): BlockId | null {
    if (!root.scope || !isList(state.nodes[root.scope])) return null;
    const slots = numbering.get(root.listGroup);
    if (!slots?.length) return null;
    const homes = slots.map((slot) => treeParent(state, slot.item));
    const scopes = new Set<BlockId>();
    for (const home of homes) {
      if (
        !home ||
        !isList(home) ||
        treeParent(state, home.id)?.id !== root.parent
      )
        return null;
      scopes.add(home.id);
    }
    // Split groups still require partitioning the display/text boundary.
    return scopes.size === 1 ? homes[0]?.id || null : null;
  }
  const locationsByRoot = new Map<R, BlockId | null>();
  function location(root: R | undefined): BlockId | null {
    if (!root) return null;
    const cached = locationsByRoot.get(root);
    if (cached !== undefined) return cached;
    const found = findLocation(root);
    locationsByRoot.set(root, found);
    return found;
  }
  return stored.map((entry): PlacedConversion<R> => {
    if (!entry.scope && !entry.origins) return entry;
    const roots = entry.bases
      ? entry.bases.map((id) => byId.get(id))
      : entry.basis
        ? [byId.get(entry.basis)]
        : [entry];
    const locations: { root: R; scope: BlockId }[] = [];
    for (const root of roots) {
      const scope = location(root);
      if (!root || !scope) return entry;
      locations.push({ root, scope });
    }
    if (entry.scope) {
      const scopes = new Set(locations.map((placed) => placed.scope));
      if (scopes.size !== 1) return entry;
      const scope = locations[0]?.scope;
      if (!scope || scope === entry.scope) return entry;
      return { ...entry, scope };
    }
    if (!entry.origins) return entry;
    const origins: {
      scope: string | null;
      sources: [BlockId, ...BlockId[]];
    }[] = [];
    const grouped = new Map<string | null, (typeof origins)[number]>();
    for (const origin of entry.origins)
      for (const source of origin.sources) {
        const owners = locations.filter((placed) =>
          placed.root.windows.some((extent) => extent.source === source),
        );
        const scopes = new Set(owners.map((placed) => placed.scope));
        if (scopes.size > 1 || (origin.scope !== null && !scopes.size))
          return entry;
        const scope = scopes.values().next().value ?? origin.scope;
        const group = grouped.get(scope);
        if (group) group.sources.push(source);
        else {
          const created: (typeof origins)[number] = {
            scope,
            sources: [source],
          };
          origins.push(created);
          grouped.set(scope, created);
        }
      }
    return JSON.stringify(origins) === JSON.stringify(entry.origins)
      ? entry
      : { ...entry, origins };
  });
}
