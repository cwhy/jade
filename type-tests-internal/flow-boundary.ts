// SPDX-License-Identifier: MPL-2.0
import {executeFlowBoundary} from '../packages/document-core/src/model/flow-boundary.js';
import type {FlowExecutionState,FlowExecutionHost,OrdinaryPartition} from '../packages/document-core/src/model/flow-boundary-state.js';
import type {BlockId} from '../packages/document-core/src/types/text.js';
import type {PartitionCommand} from '../packages/document-core/src/model/flow-family-query.js';
import type {BoundaryActive} from '../packages/document-core/src/model/boundary-retention-state.js';
declare const block:BlockId;
declare const state:FlowExecutionState,host:FlowExecutionHost,ordinary:OrdinaryPartition,command:PartitionCommand;
const inverse:BoundaryActive=executeFlowBoundary(state,command,'actor:stream:1',host,ordinary);
// @ts-expect-error Replica mutation belongs to the repartition port, not arbitrary writes.
host.write('replicas');
// @ts-expect-error Flow execution accepts only partition commands.
executeFlowBoundary(state,{kind:'textInsert',text:'x'},'actor:stream:1',host,ordinary);
// @ts-expect-error A boundary publication requires its ordinal as well as position.
host.write('boundaries').marker={block,offset:0};
void inverse;

const retainedFamily=state.listFamilies['family'];
// @ts-expect-error Retained reads cannot append structural cut identities.
if(retainedFamily)retainedFamily.order.push('cut');
// @ts-expect-error Retained reads cannot change family grammar.
if(retainedFamily)retainedFamily.kind='prose';
// @ts-expect-error Retained reads cannot delete a cut.
if(retainedFamily)delete retainedFamily.cuts['cut'];
// @ts-expect-error Retained reads cannot alter nested pin membership.
if(retainedFamily?.homePins?.[0])retainedFamily.homePins[0].before.push('cut');
if(retainedFamily){const identity:BlockId=retainedFamily.source;void identity;}
