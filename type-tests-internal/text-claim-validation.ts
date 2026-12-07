// SPDX-License-Identifier: MPL-2.0
import {reviewTextClaimStorage} from '../packages/document-core/src/model/text-claim-validation.js';
import type {TextClaimStorageRead} from '../packages/document-core/src/model/text-claim-validation.js';
import type {TextClaimState} from '../packages/document-core/src/model/text-claim-effects.js';
import type {LocationIndex} from '../packages/document-core/src/types/text.js';
declare const stored:TextClaimStorageRead,locations:(state:TextClaimStorageRead)=>Pick<LocationIndex,'has'>;
reviewTextClaimStorage(stored,locations);
// @ts-expect-error Visibility/ownership review does not certify anchors or the entire retained runtime state.
const runtime:TextClaimState=stored;
// @ts-expect-error Persisted inverse payloads remain unknown after this partial review.
stored.textMasks.any.inverse;
// @ts-expect-error Validation cannot rewrite physical deletion ownership.
stored.deleted.any='changed';
const {runs:omitted,...withoutRuns}=stored;
// @ts-expect-error Restored slices must be checked against backing runs.
reviewTextClaimStorage(withoutRuns,locations);
void [runtime,omitted];
