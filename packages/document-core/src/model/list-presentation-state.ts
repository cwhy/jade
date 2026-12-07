// SPDX-License-Identifier: MPL-2.0
import type { DocumentTopologyNode } from "../types/document.js";
import type { ContentRetirement } from "../types/retained.js";
import type {
  ListKind,
  NumberingLedger,
  NumberingLayer,
  MarkerLayer,
} from "../types/list-presentation.js";
interface Fields {
  readonly order?: number;
  readonly numbering?: NumberingLedger;
  readonly listStartLayers?: readonly NumberingLayer[];
  readonly markerBase?: ListKind;
  readonly listMarkerBase?: ListKind;
  readonly markerLayers?: readonly MarkerLayer[];
}
type Keys<N> = N extends { type: "ordered_list" }
  ? "order" | "numbering"
  : N extends { type: "bullet_list" }
    ? "order"
    : N extends { type: "paragraph" }
      ? "listStartLayers" | "listMarkerBase" | "markerLayers"
      : N extends { type: "list_item" }
        ? "markerBase" | "markerLayers"
        : never;
type Present<N extends DocumentTopologyNode> = N extends DocumentTopologyNode
  ? N &
      ContentRetirement &
      Pick<Fields, Keys<N>> & {
        readonly [K in Exclude<keyof Fields, Keys<N>>]?: never;
      }
  : never;
export type ListPresentationNode = Present<DocumentTopologyNode>;
export interface ListPresentationState {
  readonly nodes: Readonly<Record<string, ListPresentationNode>>;
}
export interface ListPresentationHost {
  write(key: "nodes"): Record<string, ListPresentationNode>;
  fail(message: string): Error;
}
export interface UncheckedListState {
  readonly nodes: Readonly<Record<string, unknown>>;
}
export function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
