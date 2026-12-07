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
import {reviewSectionInput} from '../packages/document-core/src/model/section-admission.js';
const checked=reviewSectionInput(state,input,host);
const first:SectionPart<'code'|'paragraph'>=checked[0];
// @ts-expect-error Reviewed sections are a read-only execution plan.
checked.push(first);
import {conversionEffectBatch} from '../packages/document-core/src/model/conversion-effects.js';
// @ts-expect-error An empty conversion batch cannot reach execution.
conversionEffectBatch([],'action',part=>part);
const batch=conversionEffectBatch(checked,'action',part=>part.target);
// @ts-expect-error An inverse batch cannot be used to mutate admitted sources.
batch.intents.push('code');
