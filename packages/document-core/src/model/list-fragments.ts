// SPDX-License-Identifier: MPL-2.0
// Display-only shells. Text/media keep their stored identities; a partial
// container gets a deterministic virtual identity, never a stored mutation.
import { listMarkers } from "./list-marker.js";
import type { ListPresentationState } from "./list-presentation-state.js";
import type { ContainerNode } from "../types/document.js";
import type { BlockId } from "../types/text.js";
import type { ListMarker } from "../types/read-view.js";

export type FragmentNode = ContainerNode & {
  readonly sourceContainer: BlockId;
  readonly continuation?: boolean;
  readonly sourceList?: BlockId;
  readonly markers?: readonly ListMarker[];
  readonly order?: number | undefined;
};
export type ItemFragment = {
  readonly nodes: Readonly<Record<string, FragmentNode>>;
} & (
  | { readonly id: null; readonly continuation: false }
  | { readonly id: BlockId; readonly continuation: boolean }
);
type Visit =
  | {
      readonly id: null;
      readonly first: BlockId | undefined;
      readonly selectedFirst?: never;
    }
  | {
      readonly id: BlockId;
      readonly first: BlockId;
      readonly selectedFirst: BlockId;
    };

export function fragmentItem(
  state: ListPresentationState,
  item: BlockId,
  selected: readonly BlockId[],
): ItemFragment {
  const allowed = new Set(selected),
    nodes: Record<string, FragmentNode> = {};
  const active = new Set<BlockId>();
  function visit(id: BlockId): Visit {
    const source = state.nodes[id];
    if (!source || active.has(id)) throw Error("Invalid list fragment tree");
    if (source.text || source.type === "image")
      return allowed.has(id)
        ? { id, first: id, selectedFirst: id }
        : { id: null, first: id };
    if (!source.children) return { id: null, first: undefined };
    active.add(id);
    const children: BlockId[] = [];
    let first: BlockId | undefined, selectedFirst: BlockId | undefined;
    try {
      for (const child of source.children) {
        const result = visit(child);
        first ??= result.first;
        if (result.id) {
          children.push(result.id);
          selectedFirst ??= result.selectedFirst;
        }
      }
    } finally {
      active.delete(id);
    }
    if (!children.length) return { id: null, first };
    if (first === undefined || selectedFirst === undefined)
      throw Error("Invalid list fragment selection");
    if (
      children.length === source.children.length &&
      children.every((child, i) => child === source.children[i])
    )
      return { id, first, selectedFirst };
    let key = "view:list-fragment:" + JSON.stringify([id, selectedFirst]);
    while (state.nodes[key]) key += ":";
    // The engine constructs this collision-checked display identity; it is not
    // an unchecked serialized ID supplied by a host.
    const fragmentId = key as BlockId;
    let list: Pick<FragmentNode, "sourceList" | "markers" | "order"> = {};
    if (source.type === "ordered_list" || source.type === "bullet_list") {
      const original = new Map(
        listMarkers(state, id).map((marker) => [marker.id, marker]),
      );
      const markers = children.map((child): ListMarker => {
        const fragment = nodes[child],
          marker = original.get(fragment?.sourceContainer || child);
        if (!marker) throw Error("Missing list fragment marker");
        return {
          ...marker,
          id: child,
          ...(fragment?.continuation ? { continuation: true } : {}),
        };
      });
      const leading = markers[0];
      if (!leading) throw Error("Missing list fragment marker");
      list = {
        sourceList: id,
        markers,
        ...(source.type === "ordered_list"
          ? {
              order:
                leading.type === "ordered_list" ? leading.number : undefined,
            }
          : {}),
      };
    }
    nodes[key] = Object.freeze({
      ...source,
      id: fragmentId,
      children,
      sourceContainer: id,
      ...(source.type === "list_item"
        ? { continuation: selectedFirst !== first }
        : {}),
      ...list,
    });
    return { id: fragmentId, first, selectedFirst };
  }
  const result = visit(item);
  return result.id === null
    ? { id: null, nodes, continuation: false }
    : { id: result.id, nodes, continuation: !!nodes[result.id]?.continuation };
}
