// SPDX-License-Identifier: MPL-2.0
import {compactIdentityUndo,expandIdentityUndo} from '../packages/document-core/src/model/undo-identities.js';
import {validateIdentitySpans} from '../packages/document-core/src/text/identity-spans.js';
import {isNonEmpty} from '../packages/document-core/src/collections/non-empty.js';
import type {CharacterId,Piece,BackingRuns} from '../packages/document-core/src/types/text.js';
declare const character:CharacterId,piece:Piece,runs:BackingRuns,raw:unknown,ids:readonly CharacterId[];
// @ts-expect-error One inverse cannot carry explicit IDs and compressed spans together.
compactIdentityUndo({kind:'delete',ids:[character],idSpans:[piece]});
// @ts-expect-error Stored compressed payloads have at least one span.
expandIdentityUndo({kind:'delete',idSpans:[]});
// @ts-expect-error Formatting activity names the contribution being toggled.
compactIdentityUndo({kind:'formatActive',ids:[character],active:false});
// @ts-expect-error Insertion does not use this inverse identity codec.
compactIdentityUndo({kind:'insert',ids:[character]});
const result=compactIdentityUndo({kind:'formatActive',ids:[character],active:false,contribution:'author',origin:{side:'left' as const}} as const);
const retained:'left'=result.origin.side;
if(result.ids){const id:CharacterId|undefined=result.ids[0];void id;}
validateIdentitySpans({runs},raw);
// @ts-expect-error An admitted nonempty span list is readonly to consumers.
raw.pop();
if(isNonEmpty(ids)){const first:CharacterId=ids[0];void first;}
void retained;

import {validateUndoStorage} from '../packages/document-core/src/model/undo-validation.js';
import type {UndoStorageState} from '../packages/document-core/src/model/undo-validation.js';
declare const stored: UndoStorageState;
validateUndoStorage(stored);
// @ts-expect-error Storage-specific validation does not certify executable inverses.
const executable: {kind:'delete'} = stored.effects['action']?.inverse;
// @ts-expect-error The admitted document epoch is numeric.
validateUndoStorage({epoch:'1',runs,effects:{}});
// @ts-expect-error Validation does not grant write access to retained effects.
stored.effects['action'] = {inverse:raw};
void executable;
