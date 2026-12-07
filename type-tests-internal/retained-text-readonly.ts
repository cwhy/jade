// SPDX-License-Identifier: MPL-2.0
import type {TextOwnershipState, BackingRun} from '../packages/document-core/src/types/text.js';
import type {CompactFormatStore} from '../packages/document-core/src/types/formatting.js';
declare const state:TextOwnershipState, run:BackingRun, formats:CompactFormatStore;
const replica=state.replicas['replica'];
// @ts-expect-error A reader cannot change retained replica length.
if(replica)replica.length=123;
// @ts-expect-error A reader cannot change a stored piece's source extent.
if(replica?.pieces[0])replica.pieces[0].length=123;
// @ts-expect-error Backing runs cannot replace their source characters through a reader.
run.chars=[];
// @ts-expect-error Immutable backing-format ranges cannot be extended in place.
if(run.formats[0])run.formats[0].length=10;
// @ts-expect-error Formatting readers cannot retarget a stored span's ledger.
if(formats.spans[0])formats.spans[0].value=10;
