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
import type {DisplayToken} from '../packages/document-core/src/types/read-view.js';
import type {ConversionTokenPort} from '../packages/document-core/src/model/conversion-display-plan.js';
import {conversionDisplayTokens} from '../packages/document-core/src/model/conversion-display-plan.js';
// @ts-expect-error Projected separators are newline tokens, not arbitrary text.
const separator:DisplayToken={boundary:true,id:'cut:x',right:block,char:'x',marks:[]};
// @ts-expect-error A physical character must carry a character identity.
const character:DisplayToken={id:'cut:x',char:'\n',marks:[]};
// @ts-expect-error Stored atom reads cannot supply replica identities as characters.
const tokenPort:ConversionTokenPort={kind:()=> 'code',text:()=>[{id:replica,char:'x',marks:[]}]};
declare const group:import('../packages/document-core/src/types/read-view.js').DisplayGroup;
// @ts-expect-error Display text is not a mutable source array.
conversionDisplayTokens(group,tokenPort).push(character);
void [separator,character];
import type {ConversionLayoutPort,LayoutConversion,LayoutPlacement} from '../packages/document-core/src/model/conversion-display-plan.js';
declare const layout:ConversionLayoutPort<LayoutConversion,LayoutPlacement>;
// @ts-expect-error Placement roots cannot be replica identities.
const badPlacement:LayoutPlacement={scope:block,roots:[replica]};
// @ts-expect-error Projection owners resolve sources to blocks, not replicas.
const badOwners:typeof layout.directOwners=()=>new Map([[block,replica]]);
// @ts-expect-error Display joins cannot return retained state records.
const badJoin:typeof layout.join=()=>[{id:block,active:true}];
// @ts-expect-error Projection input is readonly and does not grant mutation rights.
layout.directOwners().set(block,block);
void [badPlacement,badOwners,badJoin];
import type {DisplayGroup} from '../packages/document-core/src/types/read-view.js';
import type {DisplayJoinProjectionPort,DisplayJoinRead} from '../packages/document-core/src/model/conversion-display-plan.js';
import {joinedConversionDisplay} from '../packages/document-core/src/model/conversion-display-plan.js';
// @ts-expect-error A displayed group must have a first physical block.
const emptyGroup:DisplayGroup={id:block,type:'paragraph',blocks:[],boundaries:[]};
declare const joinPort:DisplayJoinProjectionPort<DisplayJoinRead>;
// @ts-expect-error A join resolves two block endpoints, never replica identities.
const badEndpoints:typeof joinPort={...joinPort,endpoints:()=>[block,replica]};
const joined=joinedConversionDisplay(block,[group],joinPort);
// @ts-expect-error Published boundary metadata is readonly, unlike the private builder.
joined[0]!.boundaries[0]!.hidden=true;
void [emptyGroup,badEndpoints];
