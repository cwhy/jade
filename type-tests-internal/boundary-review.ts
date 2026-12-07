// SPDX-License-Identifier: MPL-2.0
import {validateBoundaryLedger} from '../packages/document-core/src/model/boundary-review.js';
import type {BoundaryStorageRead} from '../packages/document-core/src/model/boundary-review.js';
import type {StructuralBoundary} from '../packages/document-core/src/model/boundary-recording.js';
import {isRecord} from '../packages/document-core/src/validation/primitives.js';
declare const state:BoundaryStorageRead,input:unknown;
validateBoundaryLedger(state);
// @ts-expect-error Partial ledger review does not certify a decoded document map.
state.boundaries.marker.offset;
if(isRecord(input)){
  // @ts-expect-error A generic object check does not certify marker identity/position.
  const marker:StructuralBoundary=input;
  void marker;
}

declare let inspection: unknown;
// @ts-expect-error A dictionary shape guard grants a readonly inspection view.
if (isRecord(inspection)) inspection['injected'] = true;
