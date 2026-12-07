// SPDX-License-Identifier: MPL-2.0
import type {ParagraphExitState,ParagraphExitHost,CreatedParagraphExit,ContinuationExit} from "../packages/document-core/src/model/paragraph-exit-state.js";
import {paragraphExitSteps,executeContinuationExit} from "../packages/document-core/src/model/paragraph-exit.js";
import type {BlockId} from "../packages/document-core/src/types/text.js";
declare const state:ParagraphExitState,host:ParagraphExitHost,root:BlockId;
const baseline:ContinuationExit={kind:"continuationExit",root};
const owned:CreatedParagraphExit={kind:"creationParagraphExit",root,creation:"birth",basis:null};
// @ts-expect-error Imported content does not fabricate creation ownership.
const invented:ContinuationExit={kind:"continuationExit",root,creation:"birth"};
// @ts-expect-error An owned exit cannot use the baseline scope bypass.
paragraphExitSteps(state,owned,"action",Error,false,true);
// @ts-expect-error A baseline exit requires its explicit planning mode.
paragraphExitSteps(state,baseline,"action",Error);
const planned=paragraphExitSteps(state,owned,"action",Error);
const first=planned.intents[0];
const result=executeContinuationExit(state,baseline,"action",host);
// @ts-expect-error Exit execution cannot mutate text via this command port.
host.execute({kind:"insert",text:"bad"},"action");
void [invented,first,result];
