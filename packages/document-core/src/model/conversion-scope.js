import { fragmentItem } from "./list-fragments.js";
// SPDX-License-Identifier: MPL-2.0
// Conversion changes presentation, not the retained container of an authored
// boundary. Selected item scopes retain authored grammar and numbering.
import { projectedListMarkers } from "./conversion-numbering.js";
import { listScopeLeaves, selectedListLeaves } from "./list-scope-query.js";
export {
  listScopeLeaves,
  listScopeSections,
  captureListItems,
  selectedListLeaves,
  retainedItemMembers,
  retainedConversionItems,
} from "./list-scope-query.js";
export function scopeProjection(state, parent, scope) {
  const children = listScopeLeaves(state, parent, scope);
  const owner = new Map(children.map((id) => [id, id]));
  for (const projection of [...state.joinProjection].reverse()) {
    const entry = state.listJoins[projection.boundary],
      marker = state.boundaries[`projection-cut:${entry?.id}`],
      at = children.indexOf(marker?.block);
    if (at < 0) continue;
    if (!state.nodes[marker.block]?.live || state.nodes[entry.right]?.live)
      throw Error("Invalid projected list source");
    children.splice(at + 1, 0, entry.right);
    owner.set(entry.right, owner.get(marker.block));
  }
  const sources = new Map();
  for (const id of children) {
    const visible = owner.get(id);
    if (!sources.has(visible)) sources.set(visible, []);
    sources.get(visible).push(id);
  }
  return { children, owner, sources };
}
// Virtual list runs are read-only views, never new stored identities or commands.
// Marker values come from the full canonical sequence, including converted items.
export function projectListScope(
  state,
  parent,
  scope,
  groups,
  placements = [],
) {
  const selected = new Set(groups.flatMap((g) => [...g.members]));
  const { entries } = selectedListLeaves(state, parent, scope, selected, {
      contiguous: false,
    }),
    markers = projectedListMarkers(state, scope, entries, groups);
  const result = [];
  let run = null;
  function insertRoots(roots) {
    if (roots.length) {
      run = null;
      result.push(...roots);
    }
  }
  function insert(target, side) {
    insertRoots(
      placements
        .filter((p) => p.side === side && p.target === target)
        .flatMap((p) => p.roots),
    );
  }
  function appendItem(id, marker, projectionNodes = {}) {
    if (!run || run.type !== marker.type) {
      let key = "view:list-run:" + JSON.stringify([scope, id]);
      while (state.nodes[key]) key += ":";
      run = {
        id: key,
        type: marker.type,
        live: true,
        children: [],
        sourceList: scope,
        markers: [],
        projectionNodes: {},
        ...(marker.number !== undefined ? { order: marker.number } : {}),
      };
      result.push(run);
    }
    run.children.push(id);
    run.markers.push({ ...marker, id });
    Object.assign(run.projectionNodes, projectionNodes);
  }
  insertRoots(
    placements.filter((p) => p.gap === "start").flatMap((p) => p.roots),
  );
  for (const entry of entries) {
    if (entry.selected) {
      run = null;
      for (const id of entry.leaves) {
        insert(id, "before");
        result.push(id);
        insert(id, "after");
      }
      continue;
    }
    const marker = markers.get(entry.id),
      events = new Map();
    for (const placement of placements.filter((p) => p.item === entry.id)) {
      const at =
        entry.leaves.indexOf(placement.target) +
        (placement.side === "after" ? 1 : 0);
      if (!events.has(at)) events.set(at, []);
      events.get(at).push(...placement.roots);
    }
    let start = 0;
    for (const at of [...events.keys(), entry.leaves.length]
      .sort((a, b) => a - b)
      .filter((v, i, a) => !i || v !== a[i - 1])) {
      if (at > start) {
        const part = fragmentItem(
          state,
          entry.id,
          entry.leaves.slice(start, at),
        );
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
  insertRoots(
    placements.filter((p) => p.gap === "end").flatMap((p) => p.roots),
  );
  return result.map((n) =>
    typeof n === "string"
      ? n
      : Object.freeze({
          ...n,
          children: Object.freeze(n.children),
          markers: Object.freeze(n.markers.map(Object.freeze)),
        }),
  );
}
