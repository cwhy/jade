// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
import type { DocumentTopology, ContainerNode } from "../types/document.js";
import type { NonEmpty } from "../types/content.js";

import type { JoinedSourceState } from "./retained-source-spans.js";
import type { ConversionProjection } from "./conversion-origin-plan.js";
export interface ListScopeProjectionState
  extends
    DocumentTopology,
    Pick<JoinedSourceState, "joinProjection" | "listJoins" | "boundaries"> {}

interface ItemLeaves {
  readonly id: BlockId;
  readonly leaves: readonly BlockId[];
}
export interface SelectedScopeItem extends ItemLeaves {
  readonly selected: boolean;
}
function scopeRoot(
  state: DocumentTopology,
  parent: BlockId,
  scope: BlockId,
): ContainerNode {
  const container = state.nodes[parent],
    root = state.nodes[scope];
  if (
    !container?.live ||
    (container.type !== "doc" && container.type !== "cell") ||
    !container.children?.includes(scope) ||
    !root?.live ||
    (root.type !== "ordered_list" && root.type !== "bullet_list")
  )
    throw Error("List conversion scope changed");
  return root;
}
// Active selection validates live list grammar. Retained queries intentionally
// traverse hidden descendants as well; they do not authorize editing them.
function leavesOf(
  state: DocumentTopology,
  id: BlockId,
  mode: "active" | "retained",
  seen = new Set<BlockId>(),
): BlockId[] {
  const leaves: BlockId[] = [];
  function walk(id: BlockId) {
    const node = state.nodes[id];
    if (!node || seen.has(id) || (mode === "active" && !node.live))
      throw Error("Invalid list conversion tree");
    seen.add(id);
    if (
      node.type === "paragraph" ||
      node.type === "code" ||
      node.type === "image"
    ) {
      leaves.push(id);
      return;
    }
    if (
      mode === "active" &&
      node.type !== "ordered_list" &&
      node.type !== "bullet_list" &&
      node.type !== "list_item"
    )
      throw Error("List conversion shape is not qualified");
    for (const child of node.children || []) walk(child);
  }
  walk(id);
  return leaves;
}
function scopeItems(
  state: DocumentTopology,
  parent: BlockId,
  scope: BlockId,
): readonly ItemLeaves[] {
  const root = scopeRoot(state, parent, scope),
    seen = new Set<BlockId>([scope]);
  return root.children.map((id) => ({
    id,
    leaves: leavesOf(state, id, "active", seen),
  }));
}
export function listScopeLeaves(
  state: DocumentTopology,
  parent: BlockId,
  scope: BlockId,
): readonly BlockId[] {
  scopeRoot(state, parent, scope);
  return leavesOf(state, scope, "active");
}
// Hidden joined sources retain identities; ownership maps them to the live
// block. Build a local ordering copy, never mutate a published read projection.
export function scopeProjection(
  state: ListScopeProjectionState,
  parent: BlockId,
  scope: BlockId,
): ConversionProjection {
  const children = [...listScopeLeaves(state, parent, scope)];
  const owner = new Map(children.map((id) => [id, id]));
  for (let i = state.joinProjection.length - 1; i >= 0; i--) {
    const projection = state.joinProjection[i];
    if (!projection) throw Error("Invalid projected list source");
    const entry = state.listJoins[projection.boundary];
    const marker = state.boundaries[`projection-cut:${entry?.id}`];
    const at = marker ? children.indexOf(marker.block) : -1;
    if (at < 0) continue;
    if (
      !entry ||
      !marker ||
      !state.nodes[marker.block]?.live ||
      state.nodes[entry.right]?.live
    )
      throw Error("Invalid projected list source");
    const visible = owner.get(marker.block);
    if (visible === undefined) throw Error("Invalid projected list source");
    children.splice(at + 1, 0, entry.right);
    owner.set(entry.right, visible);
  }
  const sources = new Map<BlockId, BlockId[]>();
  for (const id of children) {
    const visible = owner.get(id);
    if (visible === undefined) throw Error("Invalid projected list source");
    const group = sources.get(visible);
    if (group) group.push(id);
    else sources.set(visible, [id]);
  }
  return { children, owner, sources };
}
export function listScopeSections(
  state: DocumentTopology,
  parent: BlockId,
  scope: BlockId,
  leaves: readonly BlockId[] = listScopeLeaves(state, parent, scope),
): readonly NonEmpty<BlockId>[] {
  const sections: NonEmpty<BlockId>[] = [];
  let current: [BlockId, ...BlockId[]] | undefined;
  for (const id of leaves) {
    const node = state.nodes[id];
    if (!node) throw Error("Invalid list conversion tree");
    if (node.type === "image" || node.type === "code") {
      if (current) sections.push(current);
      current = undefined;
    } else if (current) current.push(id);
    else current = [id];
  }
  if (current) sections.push(current);
  return sections;
}
function assertContiguousItems(
  items: unknown,
  positions: ReadonlyMap<string, { readonly index: number }>,
): asserts items is NonEmpty<BlockId> {
  if (
    !Array.isArray(items) ||
    !items.length ||
    new Set(items).size !== items.length
  )
    throw Error("Select contiguous whole sibling items");
  let previous: number | undefined;
  const input: readonly unknown[] = items;
  for (const id of input) {
    const at = typeof id === "string" ? positions.get(id)?.index : undefined;
    if (at === undefined || (previous !== undefined && at !== previous + 1))
      throw Error("Select contiguous whole sibling items");
    previous = at;
  }
}
export function captureListItems(
  state: DocumentTopology,
  parent: BlockId,
  scope: BlockId,
  items: unknown,
): readonly BlockId[] {
  const entries = scopeItems(state, parent, scope);
  const byId = new Map(
    entries.map((entry, index) => [entry.id, { index, leaves: entry.leaves }]),
  );
  assertContiguousItems(items, byId);
  return items.flatMap((id) => byId.get(id)?.leaves || []);
}
export function selectedListLeaves(
  state: DocumentTopology,
  parent: BlockId,
  scope: BlockId,
  selected: ReadonlySet<BlockId>,
  { contiguous = true }: { readonly contiguous?: boolean } = {},
): {
  readonly entries: readonly SelectedScopeItem[];
  readonly leaves: readonly BlockId[];
} {
  const entries = scopeItems(state, parent, scope).map((entry) => {
    let text = 0,
      matches = 0;
    for (const id of entry.leaves)
      if (state.nodes[id]?.type === "paragraph") {
        text++;
        if (selected.has(id)) matches++;
      }
    if (matches && matches !== text)
      throw Error("Partial item subtree conversion is not qualified");
    // Selection shape errors take precedence over contiguity, as before.
    return { ...entry, selected: !!matches };
  });
  if (contiguous) {
    let started = false,
      gap = false;
    for (const entry of entries) {
      if (entry.selected) {
        if (gap) throw Error("Selected list items are no longer contiguous");
        started = true;
      } else if (started) gap = true;
    }
  }
  return {
    entries,
    leaves: entries
      .filter((entry) => entry.selected)
      .flatMap((entry) => entry.leaves),
  };
}
export function retainedItemMembers(
  state: DocumentTopology,
  scope: BlockId,
  selected: ReadonlySet<BlockId>,
): ReadonlySet<BlockId> {
  const retained = new Set(selected),
    root = state.nodes[scope];
  if (!root?.children) throw Error("Invalid list conversion tree");
  for (const item of root.children) {
    const leaves = leavesOf(state, item, "retained");
    if (leaves.some((id) => selected.has(id)))
      for (const id of leaves)
        if (state.nodes[id]?.type === "paragraph") retained.add(id);
  }
  return retained;
}
export function retainedConversionItems(
  state: DocumentTopology,
  scope: BlockId,
  numbering: readonly { readonly item: BlockId }[] | null | undefined,
): readonly BlockId[] {
  const items = new Set(state.nodes[scope]?.children || []);
  return (numbering || []).flatMap((slot) =>
    items.has(slot.item) && state.nodes[slot.item]?.live
      ? leavesOf(state, slot.item, "retained")
      : [],
  );
}
