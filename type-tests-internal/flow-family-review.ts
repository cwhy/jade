// SPDX-License-Identifier: MPL-2.0
import {validateFlowFamily} from '../packages/document-core/src/model/flow-family-review.js';
import type {SeparatedPlacementRead} from '../packages/document-core/src/model/separated-placement-review.js';
declare const state:SeparatedPlacementRead, value:unknown;
validateFlowFamily(state,value);
// @ts-expect-error A successful partial review is not a complete family certificate.
const family: {kind:'flow'; source:string}=validateFlowFamily(state,value);
// @ts-expect-error Reviewing unknown input does not narrow it to a trusted stored family.
value.regions;
void family;
