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
// @ts-expect-error Recording an erased marker cannot rewrite the ordinal registry.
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

import {publishBoundaryStarts} from '../packages/document-core/src/model/boundary-recording.js';
import {creationGapAfterStart} from '../packages/document-core/src/model/creation-queries.js';
import type {CreationGapRead} from '../packages/document-core/src/model/creation-queries.js';
declare const query:CreationGapRead;
// @ts-expect-error Creation-gap reads cannot change activity.
if(query.creations['birth'])query.creations['birth'].active=true;
// @ts-expect-error A marker gap cannot carry text lineage fields.
creationGapAfterStart(query,{codec:3,boundary:'marker',offset:1});
// @ts-expect-error Structural start publication requires a marker-table write port.
publishBoundaryStarts(state,{},new Map(),() => [],message => Error(message));
