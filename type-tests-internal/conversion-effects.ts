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
import type {DisplayJoinExecution,DisplayJoinActive} from '../packages/document-core/src/model/conversion-effects.js';
import type {ContributionInverse} from '../packages/document-core/src/types/contribution.js';
// @ts-expect-error Display activation requires an explicit lifecycle value.
const displayActivation:DisplayJoinExecution={kind:'displayJoinActive',target:'join'};
// @ts-expect-error Display Undo restores its owning contribution before a child hold.
const displayInverse:ContributionInverse<DisplayJoinActive,{kind:'listHoldActive'}>={kind:'batch',intents:[{kind:'listHoldActive'}]};
// @ts-expect-error Text conversion inverses cannot masquerade as display-join inverses.
const wrongOwner:ContributionInverse<DisplayJoinActive,never>={kind:'textConversionActive',target:'join',active:false};
void [displayActivation,displayInverse,wrongOwner];
