// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../packages/document-core/src/types/text.js";
import type {
  ListPresentationNode,
  ListPresentationHost,
} from "../packages/document-core/src/model/list-presentation-state.js";
import type {
  NumberingLayer,
  MarkerLayer,
} from "../packages/document-core/src/types/list-presentation.js";
import { changeLayers } from "../packages/document-core/src/model/contribution-layers.js";
declare const id: BlockId,
  host: ListPresentationHost,
  layers: readonly NumberingLayer[];
const item: ListPresentationNode = {
  id,
  type: "list_item",
  live: true,
  children: [],
  markerBase: "bullet_list",
};
void item;
// @ts-expect-error Only paragraphs own run-restart history.
const wrongLedger: ListPresentationNode = {
  id,
  type: "image",
  live: true,
  listStartLayers: [],
};
// @ts-expect-error A list item cannot carry its paragraph's inherited marker base.
const wrongBase: ListPresentationNode = {
  ...item,
  listMarkerBase: "ordered_list",
};
// @ts-expect-error Presentation writes cannot mutate text replicas.
host.write("replicas");
changeLayers<NumberingLayer>(
  layers,
  {
    kind: "add",
    // @ts-expect-error A numbering ledger cannot receive marker layers.
    layer: { id: "x", active: true, type: "bullet_list" } as MarkerLayer,
  },
  Error,
  { reused: "reused", changed: "changed" },
);
