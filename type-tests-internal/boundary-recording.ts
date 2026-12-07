// SPDX-License-Identifier: MPL-2.0
import {recordBoundary,recordErasureBoundary} from '../packages/document-core/src/model/boundary-recording.js';
import type {BoundaryRecordingRead,BoundaryRecordingWrite} from '../packages/document-core/src/model/boundary-recording.js';
import type {BlockId} from '../packages/document-core/src/types/text.js';
import type {StableGap} from '../packages/document-core/src/types/selection.js';
declare const state:BoundaryRecordingRead,block:BlockId;
declare const createWrite:BoundaryRecordingWrite<'boundaries'|'boundaryOrder'>;
declare const erasureWrite:BoundaryRecordingWrite<'boundaries'|'cutLinks'|'erasures'>;
const gap:Extract<StableGap,{codec:3}>=recordBoundary(state,'marker',block,0,createWrite);
recordErasureBoundary(state,'erasure','marker',0,erasureWrite);
// @ts-expect-error Creating a marker cannot alter an erasure's membership chain.
createWrite('cutLinks');
// @ts-expect-error Recording an erased marker cannot reassign marker ordinals.
erasureWrite('boundaryOrder');
void gap;

import type {BoundaryDeletionContext} from '../packages/document-core/src/model/boundary-deletion.js';
declare const deletion:BoundaryDeletionContext;
// @ts-expect-error A deletion pass can read, but cannot edit, indexed marker membership.
deletion.cuts(block).push('marker');

import type {BoundaryInsertionContext} from '../packages/document-core/src/model/boundary-insertion.js';
declare const insertion:BoundaryInsertionContext;
// @ts-expect-error An insertion reader cannot change retained predecessor membership.
insertion.preceding(undefined).add(1);
