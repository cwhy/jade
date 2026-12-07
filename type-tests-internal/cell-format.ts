// SPDX-License-Identifier: MPL-2.0
import {prepareCellFormat} from '../packages/document-core/src/commands/cell-format-plan.js';
import type {CellFormatPort} from '../packages/document-core/src/commands/cell-format-plan.js';
import type {DocumentTopology} from '../packages/document-core/src/types/document.js';
import type {TextSelection,CellSelection} from '../packages/document-core/src/types/selection.js';
declare const state:DocumentTopology,host:CellFormatPort<DocumentTopology>,text:TextSelection,cells:CellSelection;
// @ts-expect-error Cell formatting requires a captured grid selection.
prepareCellFormat(state,text,{property:'strong'},host);
// @ts-expect-error The planner excludes link operations, not just the UI.
prepareCellFormat(state,cells,{property:'link',value:null},host);
