// SPDX-License-Identifier: MPL-2.0
import type {
  FormatCell,
  FormatLayer,
} from "../packages/document-core/src/types/formatting.js";
import {
  activate,
  contribute,
} from "../packages/document-core/src/text/formatting-contributions.js";
import {
  formatReader,
  updateFormats,
} from "../packages/document-core/src/text/format-store.js";
declare const cell: FormatCell;
const changed: FormatCell = activate(cell, "author:1", false);
const maybeCell = formatReader(
  updateFormats({}, new Map([["run:0", changed]])),
)("run:0");
// @ts-expect-error A missing character history must be handled before reading it.
maybeCell.layers;
// @ts-expect-error Histories are immutable inputs, not caller-owned mutable arrays.
cell.layers.push({});
// @ts-expect-error Only supported properties may become contributions.
contribute(cell, [], "author:1", "fontSize", null);
const activeLayer = {
  id: "author:1",
  property: "strong",
  value: "strong",
  active: true,
} as const;
const toggled = activate(
  { base: [], layers: [activeLayer] },
  activeLayer.id,
  false,
);
// @ts-expect-error Toggling a layer must not retain an incorrect literal `true` return type.
const stillActive: true = toggled.layers[0]!.active;
// @ts-expect-error The runtime owns Boolean activation; strings are not valid layer states.
const invalidLayer: FormatLayer = { ...activeLayer, active: "false" };
declare const checkpoint: unknown;
// @ts-expect-error A decoded checkpoint cannot be read as a trusted formatting store.
formatReader(checkpoint);
