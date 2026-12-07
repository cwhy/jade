// SPDX-License-Identifier: MPL-2.0
import {planScopedConversionGroups} from '../packages/document-core/src/model/conversion-list-groups.js';
import type {ScopedConversionGroup,OriginalGroupSource,ScopedGroupPort} from '../packages/document-core/src/model/conversion-list-groups.js';
import type {BlockId,ReplicaId} from '../packages/document-core/src/types/text.js';
declare const block:BlockId,replica:ReplicaId,group:ScopedConversionGroup,host:ScopedGroupPort;
// @ts-expect-error An original owner requires both its concrete scope and group.
const missing:OriginalGroupSource={id:'source',scope:'scope'};
// @ts-expect-error Display ownership cannot map blocks to replicas.
planScopedConversionGroups('scope',[],[],new Map([[block,replica]]),host);
// @ts-expect-error A finalized group cannot lose its numbering witness.
const noNumbering:ScopedConversionGroup={...group,numbering:undefined};
// @ts-expect-error Returned memberships are readonly projection results.
group.members.add(block);
void [missing,noNumbering];
