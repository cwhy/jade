// SPDX-License-Identifier: MPL-2.0
import type {BlockId,ColumnId} from "../packages/document-core/src/types/text.js";
import type {Table} from "../packages/document-core/src/model/table-state.js";
import {reordered} from "../packages/document-core/src/model/table-order.js";
declare const row:BlockId,column:ColumnId,table:Table;
// @ts-expect-error Destination must belong to the same identity domain as the order.
reordered([row],[row],column);
// @ts-expect-error Retained ownership is a string or absent; null is only a witness/reset value.
const nullOwner:Table={...table,rowOrderOwner:null};
void nullOwner;
