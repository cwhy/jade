// SPDX-License-Identifier: MPL-2.0
import {captureCodeSections,captureBodySectionPlan} from '../packages/document-core/src/model/section-capture-plan.js';
import type {CodeSections,BodySections,SectionPart,CodeSectionsPort,BodySectionsPort} from '../packages/document-core/src/model/section-capture-plan.js';
import {originScopes} from '../packages/document-core/src/model/conversion-origin-plan.js';
import type {BlockId} from '../packages/document-core/src/types/text.js';
declare const parent:BlockId,code:SectionPart<'code'>,body:SectionPart<'paragraph'>,codeHost:CodeSectionsPort<object,SectionPart<'code'>>,bodyHost:BodySectionsPort<object,SectionPart<'paragraph'>>;
// @ts-expect-error Code-section conversion requires a preserved code/image barrier.
const absent:CodeSections<typeof code>={kind:'textSectionsConvert',parent,parts:[code],preserved:[]};
// @ts-expect-error Body conversion cannot contain code-targeting parts.
const wrong:BodySections<typeof body>={kind:'textSectionsConvert',target:'paragraph',parent,parts:[code],preserved:[]};
// @ts-expect-error Code capture cannot use a Body-targeting host.
captureCodeSections({},parent,[],bodyHost);
const result=captureBodySectionPlan({},parent,[],bodyHost);
// @ts-expect-error Capture may decline the multi-block path.
const required:BodySections<typeof body>=result;
// Scope-only projection reads need no fabricated source-membership witness.
originScopes({origins:[{scope:parent}]});
void [absent,wrong,required,codeHost];
