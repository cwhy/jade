// SPDX-License-Identifier: MPL-2.0
import {planConversionDisplay} from '../packages/document-core/src/model/conversion-display-plan.js';
import type {DisplayConversionEffect,ConversionDisplayPort} from '../packages/document-core/src/model/conversion-display-plan.js';
import type {BlockId,ReplicaId} from '../packages/document-core/src/types/text.js';
declare const block:BlockId,replica:ReplicaId,port:ConversionDisplayPort,effect:DisplayConversionEffect;
// @ts-expect-error Display projection consumes blocks, not replica identities.
planConversionDisplay([replica],[],new Map(),[],port);
// @ts-expect-error A text conversion cannot change a source into an image.
const image:DisplayConversionEffect={...effect,target:'image'};
const result=planConversionDisplay([block],[],new Map(),[],port);
// @ts-expect-error Display output cannot be used to mutate source membership.
result[0]!.blocks.push(block);
// @ts-expect-error Native source families are identities, not booleans.
const invalid:ConversionDisplayPort={...port,nativeCodeFamily:()=>true};
void [image,invalid];
import {projectConversionEffects} from '../packages/document-core/src/model/conversion-display-plan.js';
// @ts-expect-error Membership queries return source blocks, not replica identities.
projectConversionEffects([effect],new Map(),()=>[replica]);
const projected=projectConversionEffects([effect],new Map<BlockId,BlockId>(),()=>[block]);
// @ts-expect-error Projected membership is a readonly view, not mutable retained state.
projected[0]!.rawMembers.add(block);
