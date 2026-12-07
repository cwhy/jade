// SPDX-License-Identifier: MPL-2.0
import type { TableCreationActive } from "../packages/document-core/src/model/table-creation-state.js";
import type { TableNode } from "../packages/document-core/src/model/table-state.js";
import type { BlockId } from "../packages/document-core/src/types/text.js";
declare const inverse: TableCreationActive, block: BlockId;
// @ts-expect-error Retained text replicas cannot be replaced by block identities.
const wrongTexts: TableCreationActive = {...inverse, texts: [block]};
// @ts-expect-error Creation ownership belongs to tables, not rows.
const wrongOwner: TableNode = {id: block, type: "row", live: true, children: [], tableCreationOwner: "a"};
void [wrongTexts, wrongOwner];
