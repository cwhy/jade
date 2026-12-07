// SPDX-License-Identifier: MPL-2.0
import { planBoundaryParagraph } from "../packages/document-core/src/commands/boundary-plan.js";
import type { BoundaryParagraphPlanPort } from "../packages/document-core/src/commands/boundary-plan.js";
import { leaveTableSelection } from "../packages/document-core/src/selection/table-query.js";
import type { TableSelectionState } from "../packages/document-core/src/selection/table-query.js";
import type { TextSelection, CellSelection, BoundarySelection } from "../packages/document-core/src/types/selection.js";
import type { DocumentReadView } from "../packages/document-core/src/types/document.js";
declare const state:TableSelectionState,port:BoundaryParagraphPlanPort<TableSelectionState>,view:DocumentReadView,text:TextSelection,cells:CellSelection,boundary:BoundarySelection;
// @ts-expect-error Boundary paragraph creation cannot accept a cell rectangle.
planBoundaryParagraph(state,cells,port);
// @ts-expect-error Selection exit accepts cells/boundary, not an unrelated text range.
leaveTableSelection(state,()=>view,text);
// @ts-expect-error The boundary planner cannot submit a row deletion command.
port.apply(state,{kind:"deleteRow"});
// @ts-expect-error Initial text is textual, not a structured block payload.
planBoundaryParagraph(state,boundary,port,{text:{type:"image"}});
