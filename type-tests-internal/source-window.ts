// SPDX-License-Identifier: MPL-2.0
import {sourceWindowFor, sourceBoundaryBefore, sourceWindowMembers, displayedSourceFamily} from '../packages/document-core/src/model/source-edge-query.js';
import type {SourceFamilyRead, DisplayedSourceFamily, ConversionBoundaryId} from '../packages/document-core/src/model/source-edge-query.js';
import type {BlockId, ReplicaId} from '../packages/document-core/src/types/text.js';
declare const state:SourceFamilyRead<DisplayedSourceFamily>, retained:SourceFamilyRead, block:BlockId, replica:ReplicaId;
const extent = sourceWindowFor(state,block);
sourceWindowMembers(retained,extent); // No fabricated node/replica state required.
// @ts-expect-error Retained families need a display layout before capturing displayed bounds.
sourceWindowFor(retained,block);
// @ts-expect-error Replicas cannot identify displayed source blocks.
displayedSourceFamily(state,replica);
// @ts-expect-error Captured source extents are readonly.
extent.left='new';
// @ts-expect-error Conversion boundary IDs have a known serialized prefix.
const invalid:ConversionBoundaryId='other:boundary';
const boundary:ConversionBoundaryId=sourceBoundaryBefore(state,block);
void [invalid,boundary];
