// SPDX-License-Identifier: MPL-2.0
import type {BlockId,ColumnId,CellSelection} from "@cwhy/jade-core/types";
import type {TableDeletionScope,TableDeleteCommand,TableGeometry} from "@cwhy/jade-core/types";
declare const block:BlockId,column:ColumnId,selection:CellSelection,geometry:TableGeometry;
const rows:TableDeletionScope={axis:"rows",targets:[block],whole:false};
const all:TableDeletionScope={axis:"table",targets:[block],whole:true};
// @ts-expect-error Whole-table deletion cannot be partial.
const partialTable:TableDeletionScope={...all,whole:false};
// @ts-expect-error Row deletion targets are not column identities.
const wrongAxis:TableDeletionScope={...rows,targets:[column]};
// @ts-expect-error A reviewed delete command needs its content witness.
const unreviewed:TableDeleteCommand<{revision:number}>={kind:"tableDelete",axis:"table",selection,geometry};
void [rows,all,partialTable,wrongAxis,unreviewed];
