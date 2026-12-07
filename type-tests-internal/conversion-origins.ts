// SPDX-License-Identifier: MPL-2.0
import { subsetOrigins, assertConversionOrigins } from '../packages/document-core/src/model/conversion-origin-plan.js';
import type { ConversionOrigin, ProjectionReadPort, ConversionProjection } from '../packages/document-core/src/model/conversion-origin-plan.js';
// @ts-expect-error Admitted origins cannot be empty source claims.
const empty: ConversionOrigin = {scope:null,sources:[]};
declare const project: ProjectionReadPort<object>, projection:ConversionProjection;
let raw: unknown;
// @ts-expect-error Stored origins require admission before membership queries.
subsetOrigins(raw, []);
assertConversionOrigins({},'doc',null,raw,[],project);
subsetOrigins(raw,[]);
// @ts-expect-error A read projection cannot mutate retained source ownership.
projection.owner.set('a','b');
// @ts-expect-error A projection must provide source identity mappings, not visible offsets.
const wrong:ProjectionReadPort<object>=()=>({children:[],owner:new Map<string,number>(),sources:new Map()});
void [empty,wrong];
