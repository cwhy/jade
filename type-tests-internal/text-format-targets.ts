// SPDX-License-Identifier: MPL-2.0
import {textFormatTargets} from '../packages/document-core/src/commands/text-format-targets.js';
import type {TextFormatPort} from '../packages/document-core/src/commands/text-format-targets.js';
import type {TextSelection,CellSelection} from '../packages/document-core/src/types/selection.js';
import type {Atom} from '../packages/document-core/src/types/text.js';
declare const state:{epoch:number},host:TextFormatPort<typeof state>,range:TextSelection,cells:CellSelection;
// @ts-expect-error Text targeting cannot use a cell selection.
textFormatTargets(state,cells,host);
declare const rawAtoms:readonly Atom[];
// @ts-expect-error Opaque backing marks are not a formatting read capability.
const unchecked:TextFormatPort<typeof state>={...host,text:()=>rawAtoms};
const result=textFormatTargets(state,range,host);
// @ts-expect-error A caller cannot widen the captured target list.
result.atoms.push(result.atoms[0]!);
void unchecked;
