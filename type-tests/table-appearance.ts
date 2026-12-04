// SPDX-License-Identifier: MPL-2.0
import type {
  ResizeRowCommand,
  ResizeColumnCommand,
  TableStylePatch,
  FormatTableCommand,
  BlockId,
} from "@cwhy/jade-core/types";
declare const row: ResizeRowCommand,
  column: ResizeColumnCommand,
  block: BlockId;
const rowReset: ResizeRowCommand = { ...row, height: null };
const cellPatch: TableStylePatch = { background: null, textAlign: "right" };
const headerPatch: TableStylePatch = { headerRow: true };
void rowReset;
void cellPatch;
void headerPatch;
// @ts-expect-error Automatic height does not imply an automatic column-width command.
const columnReset: ResizeColumnCommand = { ...column, width: null };
// @ts-expect-error A column edit cannot use the row ownership witness.
const wrongWitness: ResizeColumnCommand = { ...column, expected: row.expected };
// @ts-expect-error A style patch must change at least one property.
const empty: TableStylePatch = {};
// @ts-expect-error Header and cell styles have different targets and cannot share a patch.
const mixed: TableStylePatch = { headerRow: true, textAlign: "left" };
// @ts-expect-error Alignment is a closed vocabulary, not an arbitrary CSS string.
const css: TableStylePatch = { verticalAlign: "baseline" };
const noTarget: FormatTableCommand = {
  kind: "tableFormat",
  table: block,
  // @ts-expect-error A formatting command must name at least one target.
  targets: [],
  patch: headerPatch,
};
