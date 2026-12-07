// SPDX-License-Identifier: MPL-2.0
import type {
  StyleLayer,
  StyleLedger,
  HeaderStyle,
} from "../packages/document-core/src/model/table-format-model.js";
import type { CellStyle } from "../packages/document-core/src/types/content.js";
import type {
  RestoreRowHeight,
  RestoreColumnWidth,
} from "../packages/document-core/src/model/table-size-model.js";
declare const row: RestoreRowHeight, column: RestoreColumnWidth;
const header: StyleLayer<HeaderStyle> = {
  id: "action",
  active: true,
  property: "headerRow",
  value: false,
};
const alignment: StyleLayer<CellStyle> = {
  id: "action",
  active: true,
  property: "textAlign",
  value: "center",
};
void header;
void alignment;
// @ts-expect-error A contribution's property determines its value type.
const wrongValue: StyleLayer<CellStyle> = {
  id: "action",
  active: true,
  property: "textAlign",
  value: "#ffffff",
};
const wrongLedger: StyleLedger<CellStyle> = {
  base: { background: null, verticalAlign: null, textAlign: null },
  present: [],
  // @ts-expect-error A cell ledger cannot own a table header contribution.
  layers: [header],
};
// @ts-expect-error Row restoration and column restoration carry different ownership snapshots.
const wrongRestore: RestoreColumnWidth = row;
// @ts-expect-error Resize restoration snapshots are immutable command values.
column.values.push({});
