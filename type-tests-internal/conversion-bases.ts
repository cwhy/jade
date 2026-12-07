// SPDX-License-Identifier: MPL-2.0
import {lookupConversionBases,validateConversionOwners} from '../packages/document-core/src/model/conversion-bases.js';
import type {ConversionOwnerPort,OriginalConversionClaim} from '../packages/document-core/src/model/conversion-bases.js';
import type {BlockId,ReplicaId} from '../packages/document-core/src/types/text.js';
declare const entries:readonly OriginalConversionClaim[], host:ConversionOwnerPort<object,OriginalConversionClaim>,block:BlockId,replica:ReplicaId,input:OriginalConversionClaim;
const roots=lookupConversionBases(entries,['old']);
// @ts-expect-error Missing bases remain explicit until semantic admission.
const root:OriginalConversionClaim=roots[0];
// @ts-expect-error Retained membership must identify source blocks.
validateConversionOwners({},input,[replica],host);
// @ts-expect-error Direct-source ownership cannot identify a replica.
const wrong:typeof host={...host,directOwners:()=>new Map([[block,replica]])};
// @ts-expect-error Query results do not grant retained-ledger mutation.
roots.push(input);
void [root,wrong];
