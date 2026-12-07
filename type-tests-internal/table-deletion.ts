// SPDX-License-Identifier: MPL-2.0
import type {WholeDeletion,PartialDeletion,TableDeletionActive,DeletionHost} from "../packages/document-core/src/model/table-deletion-state.js";
import type {BlockId} from "../packages/document-core/src/types/text.js";
declare const whole:WholeDeletion<string>,partial:PartialDeletion<string>,id:BlockId,host:DeletionHost;
const deleted:TableDeletionActive<string>={kind:"tableDeletionActive",active:false,expected:"a",record:whole,placeholder:{id}};
const restored:TableDeletionActive<string>={kind:"tableDeletionActive",active:true,expected:"b",record:whole,placeholder:{id,retirement:"b"}};
// @ts-expect-error A whole deleted table needs its live replacement paragraph.
const absent:TableDeletionActive<string>={...deleted,placeholder:null};
// @ts-expect-error A restored whole table must retain the replacement's retirement owner.
const noRetirement:TableDeletionActive<string>={...restored,placeholder:{id}};
// @ts-expect-error Partial deletion does not own a replacement paragraph.
const invented:TableDeletionActive<string>={...deleted,record:partial};
// @ts-expect-error Table deletion has no write capability for formatting runs.
host.write("runs");
void [deleted,restored,absent,noRetirement,invented];
