// SPDX-License-Identifier: MPL-2.0
import {conversionMembers, conversionFormattingLoss, reviewConversionContent} from '../packages/document-core/src/model/conversion-content.js';
import type {ConversionSource, ConversionMembershipState, ConversionMembershipPort, ConversionContentState, ConversionReviewSource, ConversionContentPort, ConversionReviewPort} from '../packages/document-core/src/model/conversion-content.js';
import type {BlockId, ReplicaId} from '../packages/document-core/src/types/text.js';
declare const state:ConversionMembershipState, source:ConversionSource, membership:ConversionMembershipPort<ConversionMembershipState>;
// Membership needs topology only, not fabricated replicas or joined spans.
const members = conversionMembers(state, source, membership);
// @ts-expect-error Published source membership is readonly.
members.push('new');
declare const content:ConversionContentState, entry:ConversionReviewSource, read:ConversionContentPort<ConversionContentState>, full:ConversionReviewPort<ConversionContentState>, input:unknown, replica:ReplicaId, block:BlockId;
// @ts-expect-error Formatting loss needs retained text/spans, beyond topology alone.
conversionFormattingLoss(state, entry, read);
// @ts-expect-error Untrusted review needs explicit nested admission.
reviewConversionContent(content,input,read);
// @ts-expect-error Source windows require block identities, not replica identities.
const wrong:ConversionSource = {parent:block, windows:[{source:replica,left:null,right:null}]};
reviewConversionContent(content,input,full);
void wrong;
import {currentConversionFor,retainedCodeConversion,readConversionSources} from '../packages/document-core/src/model/conversion-content.js';
import type {RetainedConversionRead,RetainedConversionState,RetainedConversionPort} from '../packages/document-core/src/model/conversion-content.js';
declare const history:RetainedConversionState, records:RetainedConversionPort<RetainedConversionState,RetainedConversionRead>;
// @ts-expect-error Retained source membership uses block identities, not replicas.
retainedCodeConversion(history,'conversion',replica,records);
// @ts-expect-error Current membership may have no active owner.
const active:RetainedConversionRead=currentConversionFor(history,block,records);
// @ts-expect-error A returned source list cannot be used to mutate retained membership.
readConversionSources(history,'conversion',records).sources.push(block);
// @ts-expect-error Retained history requires source families, beyond visible topology.
retainedCodeConversion(state,'conversion',block,records);
void active;
