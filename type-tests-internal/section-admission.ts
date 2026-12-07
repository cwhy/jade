// SPDX-License-Identifier: MPL-2.0
import { validateSectionInput } from '../packages/document-core/src/model/section-admission.js';
import type { SectionAdmissionPort, SectionAdmissionState } from '../packages/document-core/src/model/section-admission.js';
import type { SectionPart } from '../packages/document-core/src/model/section-capture-plan.js';
import type { ReplicaId } from '../packages/document-core/src/types/text.js';
declare const state: SectionAdmissionState, input: unknown, replica: ReplicaId;
declare const host: SectionAdmissionPort<SectionAdmissionState, SectionPart<'code' | 'paragraph'>>;
validateSectionInput(state, input, host);
// Outer validation does not claim to certify the complete retained/command grammar.
// @ts-expect-error Input remains unknown; semantic admission owns the full command type.
input.parts;
// @ts-expect-error Nested conversion admission cannot be omitted.
validateSectionInput(state, input, {layout: host.layout, owners: host.owners});
// @ts-expect-error Replica identities cannot be returned as display owners.
const wrong: typeof host = {...host, owners: () => [replica]};
// @ts-expect-error Admission has no authority to mutate retained nodes.
state.nodes['root'] = {live: false, type: 'doc'};
void wrong;
