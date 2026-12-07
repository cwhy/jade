// SPDX-License-Identifier: MPL-2.0
import {readDisplayEndpoints,validateDisplayBoundary} from '../packages/document-core/src/model/display-boundary-admission.js';
import type {DisplayBoundaryAdmissionPort,DisplayBoundaryState,DisplayWitnessRead} from '../packages/document-core/src/model/display-boundary-admission.js';
import type {ReplicaId} from '../packages/document-core/src/types/text.js';
declare const state:DisplayBoundaryState,host:DisplayBoundaryAdmissionPort<DisplayBoundaryState>,input:unknown,witness:DisplayWitnessRead,replica:ReplicaId;
validateDisplayBoundary(state,input,host);
// @ts-expect-error Outer admission does not falsely certify the complete retained command.
input.left.extent.source;
// @ts-expect-error Source membership must resolve to blocks, not replicas.
const wrong:typeof host={...host,members:()=>[replica]};
// @ts-expect-error Structural compatibility cannot be omitted from admission.
validateDisplayBoundary(state,input,{projection:host.projection,members:host.members,layout:host.layout});
// @ts-expect-error Resolved endpoints are immutable read results.
readDisplayEndpoints(state,witness,host).left.block='changed';
void wrong;
