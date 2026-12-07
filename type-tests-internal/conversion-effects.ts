// SPDX-License-Identifier: MPL-2.0
import type {ConversionExecution,ConversionInverse,ConversionChildEffect,ConversionEffectEntry} from '../packages/document-core/src/model/conversion-effects.js';
declare const entry:ConversionEffectEntry;
// @ts-expect-error Activation requires an explicit lifecycle value.
const active:ConversionExecution={kind:'textConversionActive',target:'c'};
// @ts-expect-error A conversion Undo batch must begin by restoring its contribution.
const inverse:ConversionInverse<{kind:'child'}>={kind:'batch',intents:[{kind:'child'}]};
// @ts-expect-error The conversion's formatting child removes marks, not adds them.
const mark:ConversionChildEffect={kind:'format',ids:['x'],property:'strong',value:true};
// @ts-expect-error Retained entries cannot be mutated through the query port.
entry.active=false;
void [active,inverse,mark];
