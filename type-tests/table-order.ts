// SPDX-License-Identifier: MPL-2.0
import type {BlockId, ColumnId, TableMoveCommand, RestoreTableOrder, DistributeColumnsCommand, RestoreDistributedWidths, DistributionWitness} from "@cwhy/jade-core/types";
declare const table:BlockId,row:BlockId,column:ColumnId,witness:DistributionWitness;
const move:TableMoveCommand={kind:"tableMove",table,axis:"rows",targets:[row],before:null,expected:{order:[row],owner:null}};
const restore:RestoreTableOrder={kind:"restoreTableOrder",table,axis:"columns",order:[column],owner:null,expected:{order:[column],owner:"a"}};
const distribute:DistributeColumnsCommand={kind:"tableDistributeColumns",table,expected:witness};
// @ts-expect-error Row moves cannot target logical columns.
const wrongAxis:TableMoveCommand={...move,targets:[column]};
// @ts-expect-error Column restoration cannot restore row identities.
const wrongRestore:RestoreTableOrder={...restore,order:[row]};
// @ts-expect-error Move selection must be nonempty.
const empty:TableMoveCommand={...move,targets:[]};
// @ts-expect-error Restoring distributed sizes requires the per-cell prior values.
const missing:RestoreDistributedWidths={kind:"restoreDistributedWidths",table,expected:witness};
void [move,restore,distribute,wrongAxis,wrongRestore,empty,missing];
