// SPDX-License-Identifier: MPL-2.0
import {conversionStylesJoin} from '../packages/document-core/src/model/conversion-join-query.js';
import type {JoinConversionClaim, ConversionJoinState, ConversionJoinPort} from '../packages/document-core/src/model/conversion-join-query.js';
import type {BlockId, ReplicaId} from '../packages/document-core/src/types/text.js';
declare const state:ConversionJoinState, host:ConversionJoinPort<ConversionJoinState, JoinConversionClaim>, left:BlockId, right:BlockId, replica:ReplicaId;
conversionStylesJoin(state,left,right,host);
// @ts-expect-error Join queries use block identities, not replicas.
conversionStylesJoin(state,left,replica,host);
// @ts-expect-error A source's display owner must be another block.
const wrong:typeof host = {...host,projection:()=>({owner:new Map([[left,replica]])})};
// @ts-expect-error Retirement checks are required before style compatibility.
conversionStylesJoin(state,left,right,{ledger:host.ledger,projection:host.projection,scopedProjection:host.scopedProjection,members:host.members,family:host.family});
// @ts-expect-error Query state grants no topology mutation authority.
state.nodes['source']={type:'code'};
void wrong;
