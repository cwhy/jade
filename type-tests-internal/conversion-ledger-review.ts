// SPDX-License-Identifier: MPL-2.0
import {reviewConversionLedger} from '../packages/document-core/src/model/conversion-ledger-review.js';
import type {StoredConversionEnvelope,ConversionLedgerPort} from '../packages/document-core/src/model/conversion-ledger-review.js';
declare const entry:StoredConversionEnvelope,port:ConversionLedgerPort<object>;
// @ts-expect-error The retained envelope has not admitted a source-window grammar.
entry.windows[0].source;
// @ts-expect-error Stored contributions require an explicit lifecycle state.
const incomplete:StoredConversionEnvelope={id:'conversion'};
// @ts-expect-error Query/admission cannot mutate a retained contribution.
entry.active=false;
const {retired,...missingLifecycle}=port;
// @ts-expect-error Lifecycle review is required before semantic admission.
reviewConversionLedger({},missingLifecycle);
void [incomplete,retired];
import type {StoredDisplayJoinEnvelope,DisplayLedgerPort} from '../packages/document-core/src/model/conversion-ledger-review.js';
declare const display:StoredDisplayJoinEnvelope,displayHost:DisplayLedgerPort<unknown>;
// @ts-expect-error Inactive edge payloads remain unknown until semantic review.
display.left.extent.source;
// @ts-expect-error Validated envelope reads do not permit contribution mutation.
display.active=false;
// @ts-expect-error Current endpoint validation cannot be omitted from ledger review.
const incompleteDisplay:DisplayLedgerPort<unknown>={entries:displayHost.entries,parentKind:displayHost.parentKind,retired:displayHost.retired};
void incompleteDisplay;
