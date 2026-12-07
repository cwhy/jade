// SPDX-License-Identifier: MPL-2.0
import {reviewSeparatedPlacement} from '../packages/document-core/src/model/separated-placement-review.js';
import type {SeparatedPlacementRead} from '../packages/document-core/src/model/separated-placement-review.js';
import type {AuthoredNeighbours} from '../packages/document-core/src/model/neighbor-storage.js';
declare const state:SeparatedPlacementRead, input:unknown;
reviewSeparatedPlacement(state,input);
// @ts-expect-error Partial placement admission does not certify a complete state or cut.
const certified: AuthoredNeighbours = reviewSeparatedPlacement(state,input);
// @ts-expect-error Admission cannot replace the retained node registry.
state.nodes = {};
// @ts-expect-error Admission cannot rewrite a node kind.
state.nodes['item']!.type = 'paragraph';
void certified;
