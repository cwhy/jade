// SPDX-License-Identifier: MPL-2.0
import { fragmentItem } from "./list-fragments.js";
import { projectedListMarkers } from "./conversion-numbering.js";
import { selectedListLeaves } from "./list-scope-query.js";
import type { FragmentNode } from "./list-fragments.js";
import type { ConversionMarkerGroup } from "./conversion-numbering.js";
import type { ListPresentationState } from "./list-presentation-state.js";
import type { ListMarker } from "../types/read-view.js";
import type { BlockId } from "../types/text.js";
import type { SourceSide } from "./source-edge-query.js";
export {
  scopeProjection,
  listScopeLeaves,
  listScopeSections,
  captureListItems,
  selectedListLeaves,
  retainedItemMembers,
  retainedConversionItems,
} from "./list-scope-query.js";

// A read capability, not an admission/placement command. Resolved gaps may
// retain historical target/side fields from the original placement record.
export interface ListDisplayPlacement {
  readonly roots: readonly BlockId[];
  readonly gap?: "start" | "end";
  readonly target?: BlockId;
  readonly side?: SourceSide;
  readonly item?: BlockId;
}
interface RunFields {
  readonly id: BlockId;
  readonly live: true;
  readonly children: readonly BlockId[];
  readonly sourceList: BlockId;
  readonly markers: readonly ListMarker[];
  readonly projectionNodes: Readonly<Record<string, FragmentNode>>;
}
type RunKind =
  | { readonly type: "ordered_list"; readonly order: number }
  | { readonly type: "bullet_list"; readonly order?: never };
export type ListDisplayRun = RunFields & RunKind;
type MutableRun = Omit<RunFields, "children" | "markers" | "projectionNodes"> &
  RunKind & {
    children: BlockId[];
    markers: ListMarker[];
    projectionNodes: Record<string, FragmentNode>;
  };
function append<K, V>(map: Map<K, V[]>, key: K, values: readonly V[]) {
  const group = map.get(key);
  if (group) group.push(...values);
  else map.set(key, [...values]);
}
// Virtual runs are readonly views; stored identities and numbering stay intact.
export function projectListScope(
  state: ListPresentationState,
  parent: BlockId,
  scope: BlockId,
  groups: readonly ConversionMarkerGroup[],
  placements: readonly ListDisplayPlacement[] = [],
): readonly (BlockId | ListDisplayRun)[] {
  const selected = new Set(groups.flatMap((group) => [...group.members]));
  const { entries } = selectedListLeaves(state, parent, scope, selected, {
    contiguous: false,
  });
  const markers = projectedListMarkers(state, scope, entries, groups);
  const result: (BlockId | MutableRun)[] = [];
  let run: MutableRun | null = null;
  const startRoots: BlockId[] = [],
    endRoots: BlockId[] = [];
  const before = new Map<BlockId, BlockId[]>(),
    after = new Map<BlockId, BlockId[]>();
  const byItem = new Map<BlockId, ListDisplayPlacement[]>();
  // Preserve input order within every index, including records with both a
  // resolved gap and historical target fields. Do not reinterpret that record.
  for (const placement of placements) {
    if (placement.gap === "start") startRoots.push(...placement.roots);
    if (placement.gap === "end") endRoots.push(...placement.roots);
    if (placement.target !== undefined) {
      if (placement.side === "before")
        append(before, placement.target, placement.roots);
      if (placement.side === "after")
        append(after, placement.target, placement.roots);
    }
    if (placement.item !== undefined)
      append(byItem, placement.item, [placement]);
  }
  function insertRoots(roots: readonly BlockId[]) {
    if (roots.length) {
      run = null;
      result.push(...roots);
    }
  }
  function appendItem(
    id: BlockId,
    marker: ListMarker,
    projectionNodes: Readonly<Record<string, FragmentNode>>,
  ) {
    if (!run || run.type !== marker.type) {
      let key = "view:list-run:" + JSON.stringify([scope, id]);
      while (state.nodes[key]) key += ":";
      // Constructed, collision-checked virtual identity; never stored admission.
      const fields: Omit<MutableRun, "type" | "order"> & {
        type: ListMarker["type"];
      } = {
        id: key as BlockId,
        type: marker.type,
        live: true,
        children: [],
        sourceList: scope,
        markers: [],
        projectionNodes: {},
      };
      run =
        marker.type === "ordered_list"
          ? { ...fields, type: marker.type, order: marker.number }
          : { ...fields, type: marker.type };
      result.push(run);
    }
    run.children.push(id);
    run.markers.push({ ...marker, id });
    Object.assign(run.projectionNodes, projectionNodes);
  }
  insertRoots(startRoots);
  for (const entry of entries) {
    if (entry.selected) {
      run = null;
      for (const id of entry.leaves) {
        insertRoots(before.get(id) || []);
        result.push(id);
        insertRoots(after.get(id) || []);
      }
      continue;
    }
    const marker = markers.get(entry.id),
      events = new Map<number, BlockId[]>();
    if (!marker) throw Error("Missing projected list marker");
    for (const placement of byItem.get(entry.id) || []) {
      const at =
        (placement.target === undefined
          ? -1
          : entry.leaves.indexOf(placement.target)) +
        (placement.side === "after" ? 1 : 0);
      append(events, at, placement.roots);
    }
    let start = 0;
    for (const at of [...new Set([...events.keys(), entry.leaves.length])].sort(
      (a, b) => a - b,
    )) {
      if (at > start) {
        const part = fragmentItem(
          state,
          entry.id,
          entry.leaves.slice(start, at),
        );
        if (part.id === null) throw Error("Missing projected list fragment");
        appendItem(
          part.id,
          { ...marker, ...(part.continuation ? { continuation: true } : {}) },
          part.nodes,
        );
      }
      insertRoots(events.get(at) || []);
      start = at;
    }
  }
  insertRoots(endRoots);
  return result.map((node) =>
    typeof node === "string"
      ? node
      : Object.freeze({
          ...node,
          children: Object.freeze(node.children),
          markers: Object.freeze(
            node.markers.map((marker) => Object.freeze(marker)),
          ),
        }),
  );
}
