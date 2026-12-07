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
