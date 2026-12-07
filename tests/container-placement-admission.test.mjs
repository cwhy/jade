// SPDX-License-Identifier: MPL-2.0
import test from 'node:test';
import {validateDisplaySlot} from '../packages/document-core/src/model/display-placement-query.js';
import assert from 'node:assert/strict';
import {validateContainerHome,validateContainerLayouts} from '../packages/document-core/src/model/container-placement-admission.js';

test('retained placement admission rejects coerced identities and malformed image fences',()=>{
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
  const state={root:'1',listFamilies:{},nodes:{...nodes,'5':{id:'5',type:'image',live:true}}};
  state.nodes['1']={...nodes['1'],sectionMoves:[{id:'move',active:true,parent:'1',section:{nodes:['5'],windows:[]}}]};
  const slot={after:'move',preferred:'previous',previous:{node:'5',edge:null,move:'move',placement:null},next:null};
  validateDisplaySlot(state,slot,'1');
  for(const edge of [false,0,'',undefined]) {
    const bad={...slot,previous:{...slot.previous,edge}},before={...bad.previous};
    assert.throws(()=>validateDisplaySlot(state,bad,'1'),/invalid retained fence/);
    assert.deepEqual(bad.previous,before);
  }

});
