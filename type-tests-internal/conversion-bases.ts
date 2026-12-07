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
import {retainsOriginalList,originalConversionBases} from '../packages/document-core/src/model/conversion-bases.js';
import type {RetainedListClaim,RetainedListState} from '../packages/document-core/src/model/conversion-bases.js';
declare const retainedState:RetainedListState,claim:RetainedListClaim;
// @ts-expect-error Eligibility requires explicit lifecycle state, not an optional guess.
retainsOriginalList(retainedState,{parent:'doc',scope:'list'},()=>false);
// @ts-expect-error Read eligibility cannot mutate retained container topology.
retainedState.nodes['doc']!.children!.push('scope');
const original=originalConversionBases({id:'owner',basis:'unknown'},()=>[{id:'other'}]);
// @ts-expect-error A missing retained owner must be handled, not asserted present.
original[0].id;
// @ts-expect-error Returning owners does not grant mutation of the query's array.
original.push({id:'extra'});
void claim;
const variants=originalConversionBases({id:'view',basis:'stored',projected:true},()=>[{id:'stored',stored:true}]);
declare const variant:NonNullable<(typeof variants)[number]>;
// @ts-expect-error Stored originals do not inherit the requesting view's metadata.
variant.projected;
