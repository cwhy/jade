// SPDX-License-Identifier: MPL-2.0
import {prepareInlineFormat,summarizeFormat} from '../packages/document-core/src/commands/inline-format-plan.js';
import type {FormattingAtom} from '../packages/document-core/src/commands/inline-format-plan.js';
declare const atoms:readonly FormattingAtom[];
// @ts-expect-error Toggle actions cannot carry color values.
prepareInlineFormat(atoms,{property:'strong',value:{type:'color',attrs:{color:'red'}}});
// @ts-expect-error Color actions require a value or explicit null.
prepareInlineFormat(atoms,{property:'color'});
// @ts-expect-error A link cannot carry a color payload.
prepareInlineFormat(atoms,{property:'link',value:{type:'color',attrs:{color:'red'}}});
// @ts-expect-error Color and highlight are different assignments.
prepareInlineFormat(atoms,{property:'color',value:{type:'highlight',attrs:{color:'red'}}});
// @ts-expect-error Clearing does not take a value.
prepareInlineFormat(atoms,{property:'clearFormat',value:null});
const summary=summarizeFormat(atoms,'strong');
// @ts-expect-error Formatting queries cannot mutate captured identities.
summary.ids.push(atoms[0]!.id);
prepareInlineFormat(atoms,{property:'strong',value:undefined});
prepareInlineFormat(atoms,{property:'link',value:null});
