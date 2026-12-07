// SPDX-License-Identifier: MPL-2.0
// An Enter's right-hand text partition retains its authored marker even when
// boundary materialization assigns that paragraph to a different wrapper.
import { changeLayers } from "./contribution-layers.js";
import type {
  ListKind,
  ListMarkerIntent,
  ListMarkerActive,
  MarkerLayer,
  PresentedMarker,
} from "../types/list-presentation.js";
import type { BlockId } from "../types/text.js";
import type {
  ListPresentationState,
  ListPresentationHost,
  ListPresentationNode,
  UncheckedListState,
} from "./list-presentation-state.js";
import { record } from "./list-presentation-state.js";
import { treeParent } from "./tree.js";
import { runStart } from "./list-numbering.js";
const isType = (t: unknown): t is ListKind =>
  t === "ordered_list" || t === "bullet_list";
function projectMarker(
  node: ListPresentationNode,
  fallback: ListKind,
  paragraph: ListPresentationNode | undefined,
): ListKind {
  let type = paragraph?.listMarkerBase ?? node.markerBase ?? fallback;
  for (const layer of node.markerLayers || [])
    if (layer.active) type = layer.type;
  for (const layer of paragraph?.markerLayers || [])
    if (layer.active) type = layer.type;
  return type;
}
export function itemMarker(
  state: ListPresentationState,
  id: BlockId,
): ListKind {
  const n = state.nodes[id],
    list = treeParent(state, id);
  if (n?.type !== "list_item" || !list || !isType(list.type))
    throw Error("Marker requires a list item");
  return projectMarker(
    n,
    list.type,
    n.children[0] ? state.nodes[n.children[0]] : undefined,
  );
}
export function validateMarkerType(type: unknown): asserts type is ListKind {
  if (!isType(type)) throw Error("Invalid list marker type");
}
export function executeMarker(
  state: ListPresentationState,
  intent: ListMarkerIntent,
  action: string,
  { write, fail }: ListPresentationHost,
): ListMarkerActive {
  const key = intent.block ? "block" : "item",
    id = intent.block || intent.item,
    n = id === undefined ? undefined : state.nodes[id];
  if (key === "block") {
    if (n?.type !== "paragraph") throw fail("Marker item unavailable");
  } else if (n?.type !== "list_item") throw fail("Marker item unavailable");
  if (intent.kind === "listMarker" && !n.live)
    throw fail("Marker item unavailable");
  if (intent.kind === "listMarker") validateMarkerType(intent.type);
  const next = changeLayers(
    n.markerLayers || [],
    intent.kind === "listMarker"
      ? { kind: "add", layer: { id: action, type: intent.type, active: true } }
      : { kind: "toggle", target: intent.target, active: intent.active },
    fail,
    {
      reused: "Reused marker contribution",
      changed: "Marker lifecycle changed",
    },
  );
  write("nodes")[n.id] = { ...n, markerLayers: next };
  return {
    kind: "listMarkerActive",
    ...(key === "block" ? { block: n.id } : { item: n.id }),
    target: intent.kind === "listMarker" ? action : intent.target,
    active: intent.kind === "listMarker" ? false : !intent.active,
  };
}
export function validateMarkers(state: UncheckedListState) {
  for (const raw of Object.values(state.nodes)) {
    const n = record(raw);
    if (n.listMarkerBase !== undefined) {
      if (n.type !== "paragraph")
        throw Error("Inherited list marker on non-paragraph");
      validateMarkerType(n.listMarkerBase);
    }
    if (n.markerBase !== undefined) {
      if (n.type !== "list_item") throw Error("Marker base on non-item");
      validateMarkerType(n.markerBase);
    }
    if (n.markerLayers !== undefined) {
      if (
        (n.type !== "list_item" && n.type !== "paragraph") ||
        !Array.isArray(n.markerLayers)
      )
        throw Error("Invalid marker layers");
      const seen = new Set();
      for (const rawLayer of n.markerLayers as unknown[]) {
        const l = record(rawLayer);
        if (
          typeof l.id !== "string" ||
          !l.id ||
          seen.has(l.id) ||
          typeof l.active !== "boolean"
        )
          throw Error("Invalid marker contribution");
        seen.add(l.id);
        validateMarkerType(l.type);
      }
    }
  }
}

// Derived presentation only. Ordered counters skip bullet items; changing one
// item's marker never mutates the other items' stored style or numbering.
function itemNode(
  state: ListPresentationState,
  id: BlockId | undefined,
): Extract<ListPresentationNode, { type: "list_item" }> {
  const node = id ? state.nodes[id] : undefined;
  if (node?.type !== "list_item") throw Error("Marker requires a list item");
  return node;
}
function child(
  state: ListPresentationState,
  node: { readonly children: readonly BlockId[] },
  at: number,
) {
  const id = node.children[at];
  return id ? state.nodes[id] : undefined;
}
export function listMarkers(
  state: ListPresentationState,
  list: BlockId,
): PresentedMarker[] {
  const n = state.nodes[list];
  if (!n || (n.type !== "ordered_list" && n.type !== "bullet_list"))
    throw Error("Not a list");
  let next = n.order ?? 1;
  return n.children.map((id) => {
    const item = itemNode(state, id),
      paragraph = child(state, item, 0),
      type = projectMarker(item, n.type, paragraph);
    if (type === "ordered_list") {
      next = runStart(paragraph) ?? next;
      return { id, type, number: next++ };
    }
    return { id, type };
  });
}
export function enterMarker(
  state: ListPresentationState,
  item: BlockId,
  offset: number,
): ListKind {
  const n = itemNode(state, item),
    paragraph = child(state, n, 0),
    nested = child(state, n, 1),
    explicit =
      (paragraph?.markerLayers || []).some((l) => l.active) ||
      paragraph?.listMarkerBase !== undefined ||
      n.markerBase !== undefined ||
      (n.markerLayers || []).some((l) => l.active);
  return !explicit && offset > 0 && isType(nested?.type)
    ? nested.type
    : itemMarker(state, item);
}

// Inactive style history is retained for Redo but is not a live topology edit.
export function structuralMarkerShape<
  N extends { readonly markerLayers?: readonly MarkerLayer[] },
>(node: N) {
  if (!node.markerLayers || node.markerLayers.some((l) => l.active))
    return node;
  const { markerLayers, ...rest } = node;
  return rest;
}

// A captured marker slot keeps its original source/wrapper identities even if
// their boundary has subsequently rejoined. This accessor does not revive them.
export function retainedMarker(
  state: ListPresentationState,
  item: BlockId,
  block: BlockId,
  fallback: ListKind,
): ListKind {
  return projectMarker(itemNode(state, item), fallback, state.nodes[block]);
}
