// SPDX-License-Identifier: MPL-2.0
import {placedConversionLedger} from '../packages/document-core/src/model/conversion-placement.js';
import type {ConversionPlacementClaim,ConversionPlacementState} from '../packages/document-core/src/model/conversion-placement.js';
import type {BlockId,ReplicaId} from '../packages/document-core/src/types/text.js';
declare const state:ConversionPlacementState<ConversionPlacementClaim & {readonly metadata:'kept'}>,block:BlockId,replica:ReplicaId;
const result=placedConversionLedger(state);
const metadata:'kept'|undefined=result[0]?.metadata;
// @ts-expect-error Read projections are not mutable retained ledgers.
result.push({});
// @ts-expect-error Numbering points to an item, not a text replica.
const numbering:NonNullable<ConversionPlacementClaim['numbering']>=[{item:replica}];
// @ts-expect-error Source windows require block identities, not visible offsets.
const windows:ConversionPlacementClaim['windows']=[{source:2}];
// @ts-expect-error Projected origins cannot mutate stored claims.
result[0]?.origins?.[0]?.sources.push(block);
void [metadata,numbering,windows];
