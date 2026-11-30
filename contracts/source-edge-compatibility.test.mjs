// SPDX-License-Identifier: MPL-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Room} from '@cwhy/jade-collaboration/room';
import {Client} from '@cwhy/jade-collaboration/client';
import {DocumentSession} from '@cwhy/jade-collaboration/session';
import {WIRE_VERSION,requireWireVersion} from '@cwhy/jade-protocol';
import {STORAGE_CODEC} from '@cwhy/jade-core/storage';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/alpha23-adjacent-checkpoint.json',import.meta.url))),clone=x=>structuredClone(x),legacy=s=>({...s,storageCodec:54});
for(const acknowledged of [false,true])test(`actual alpha23 adjacent pending/lost acknowledgement survives load; saved=${acknowledged}`,()=>{
 const before=JSON.stringify(fixture),client=new Client('writer','legacy',null,fixture.saved),room=new Room(null,acknowledged?fixture.lostAcknowledgement:fixture.checkpoint);
 assert.deepEqual(client.pending,[fixture.pending]);assert.deepEqual(legacy(client.state),fixture.expected);
 const receipt=room.accept(fixture.pending);assert.equal(receipt.outcome,'accepted');client.receive(room.snapshot());assert.equal(client.pending.length,0);assert.equal(client.recovery.length,0);assert.deepEqual(legacy(room.record.state),fixture.expected);assert.deepEqual(room.accept(fixture.pending),receipt);assert.equal(JSON.stringify(fixture),before);
});
for(const failWrite of [false,true])test(`wire60 journal is persisted before connecting, failed write=${failWrite}`,async()=>{
 const saved={checkpoint:{wire:60,record:fixture.checkpoint,cursor:1},events:[],head:{stream:'legacy',seq:1,pending:[fixture.pending],cursor:1}},before=JSON.stringify(saved),trace=[];
 const ports={openJournal:async()=>({read:async()=>clone(saved),write:async(head,events,checkpoint)=>{trace.push({kind:'write',head,checkpoint});if(failWrite)throw Error('mock disk failure');},close(){}}),readCheckpoint:async()=>{throw Error('unexpected checkpoint read');},connect:()=>{trace.push({kind:'connect'});return{readyState:0,send(){},close(){}};},createStream:()=>{throw Error('unexpected stream creation');},now:()=>0,schedule:()=>0,cancel(){},openState:1,checkpointEvery:100};
 if(failWrite){await assert.rejects(()=>DocumentSession.open('mock','writer',()=>{},ports),/mock disk failure/);assert.equal(trace.some(t=>t.kind==='connect'),false);}else{const s=await DocumentSession.open('mock','writer',()=>{},ports);assert.equal(trace[0].kind,'write');assert.equal(trace[0].checkpoint.wire,WIRE_VERSION);assert.equal(trace[0].checkpoint.record.state.storageCodec,STORAGE_CODEC);assert.deepEqual(s.client.pending,[fixture.pending]);s.close();}
 assert.equal(JSON.stringify(saved),before);assert.throws(()=>requireWireVersion(60),/mismatch/);
});
test('an old queued boundary cannot split a newly extended code group; rejection is durable',()=>{
 const room=new Room(null,fixture.checkpoint);
 assert.equal(room.accept(fixture.pendingSplit).outcome,'accepted');const before=room.record.state;
 const receipt=room.accept(fixture.pending);assert.equal(receipt.outcome,'rejected');assert.match(receipt.reason,/boundary review/);assert.equal(room.record.state,before);assert.deepEqual(room.accept(fixture.pending),receipt);
});
