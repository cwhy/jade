// SPDX-License-Identifier: MPL-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {validateContainerHome,validateContainerLayouts} from '../packages/document-core/src/model/container-placement-admission.js';

test('retained placement admission rejects coerced identities without changing input',()=>{
  const nodes={
    '1':{id:'1',type:'doc',live:true,children:['2','4']},
    '2':{id:'2',type:'ordered_list',live:true,children:[]},
    '3':{id:'3',type:'paragraph',live:true},
    '4':{id:'4',type:'paragraph',live:true},
  };
  const home={parent:'1',placement:null,previous:null,next:null};
  validateContainerHome({nodes},home);
  const entry={scope:'2',anchor:'3',side:'after',roots:['4']};
  const baseline=()=>({nodes:{...nodes,'1':{...nodes['1'],listInterruptions:[entry]}}});
  validateContainerLayouts(baseline());
  for(const input of [1,['1'],{toString:()=> '1'}]) {
    const bad={...home,parent:input},before={...bad};
    assert.throws(()=>validateContainerHome({nodes},bad),/invalid outer home/);
    assert.deepEqual(bad,before);
  }
  for(const field of ['scope','anchor'])for(const input of [Number(entry[field]),[entry[field]],{toString:()=>entry[field]}]) {
    const state=baseline(),bad={...entry,[field]:input};
    state.nodes['1'].listInterruptions=[bad];
    assert.throws(()=>validateContainerLayouts(state),/Invalid list interruption/);
    assert.equal(state.nodes['1'].listInterruptions[0],bad);
    assert.equal(bad[field],input);
  }
});
