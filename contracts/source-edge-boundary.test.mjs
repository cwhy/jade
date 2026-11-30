// SPDX-License-Identifier: MPL-2.0
import {captureCellRange} from '@cwhy/jade-core/table-selection';
// Original offline delivery gate; expected visible outcomes are unchanged.
import test from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '@cwhy/jade-core/model';
import { documentView } from '@cwhy/jade-core/document-read';
import { previewConversion, planConversion } from '@cwhy/jade-core/conversion';
import { captureRange } from '@cwhy/jade-core/selection';
import { planEnter, planAdjacentParagraph, planClearCells, previewTableDelete, planTableDelete } from '@cwhy/jade-core/commands';
import { Room } from '@cwhy/jade-collaboration/room';
import { replay } from '@cwhy/jade-collaboration/replay';
const op = (actor, seq, intent) => ({actor, stream:'boundary-gate', seq, id:`${actor}:boundary-gate:${seq}`, epoch:1, modelVersion:2, intent});
for (const container of ['doc','cell']) for (const peerFirst of [true,false]) {
  test(`${container}: offline Enter and converted-code exit; peerFirst=${peerFirst}`, () => {
    const nodes = {doc:{id:'doc',type:'doc',live:true,children:['a','b']},a:{id:'a',type:'paragraph',live:true},b:{id:'b',type:'paragraph',live:true}};
    if(container === 'cell') {
      nodes.doc.children=['table'];
      Object.assign(nodes,{table:{id:'table',type:'table',live:true,children:['row']},row:{id:'row',type:'row',live:true,children:['cell']},cell:{id:'cell',type:'cell',live:true,children:['a','b']}});
    }
    const initial = seed(nodes,{a:[{text:'Alpha'}],b:[{text:'Beta'}]});
    let room = new Room(initial), journal = room.snapshot();
    function accept(command) {
      const receipt = room.accept(command);
      assert.equal(receipt.outcome,'accepted',receipt.reason);
      journal = replay(journal,{op:command,receipt});
      assert.deepEqual(journal,room.snapshot());
      room = new Room(null,JSON.parse(JSON.stringify(room.snapshot())));
      assert.deepEqual(room.accept(command),receipt);
      return room.record.state;
    }
    const peer = op('peer',1,planEnter(initial,captureRange(initial,{block:'b',offset:2},{block:'b',offset:2}),op('peer',1)).intent);
    let state = accept(op('author',1,planConversion(initial,previewConversion(initial,container,['a','b'],'code'),op('author',1)).intent));
    const exit = op('author',2,planAdjacentParagraph(state,'a',op('author',2),{side:'after',reuse:true}).intent);
    for(const command of peerFirst?[peer,exit]:[exit,peer]) state=accept(command);
    let view = documentView(state);
    const paragraph = 'author:boundary-gate:2:paragraph';
    assert.deepEqual(view.node(container).children,['a',paragraph]);
    assert.equal(view.node('a').type,'code');
    assert.equal(view.text('a').map(x=>x.char).join(''),'Alpha\nBe\nta');
    assert.equal(view.node(paragraph).type,'paragraph');
    state=accept(op('author',3,{kind:'undo',target:exit.id}));
    view=documentView(state);
    assert.deepEqual(view.node(container).children,['a']);
    assert.equal(view.text('a').map(x=>x.char).join(''),'Alpha\nBe\nta');
    state=accept(op('peer',2,{kind:'undo',target:peer.id}));
    assert.equal(documentView(state).text('a').map(x=>x.char).join(''),'Alpha\nBeta');
  });
}

function setup(container='doc') {
 const nodes={doc:{id:'doc',type:'doc',live:true,children:['b']},b:{id:'b',type:'paragraph',live:true}};
 if(container==='cell') {nodes.doc.children=['table'];Object.assign(nodes,{table:{id:'table',type:'table',live:true,children:['row']},row:{id:'row',type:'row',live:true,children:['cell']},cell:{id:'cell',type:'cell',live:true,children:['b']}});}
 const initial=seed(nodes,{b:[{text:'Beta'}]});
 let room=new Room(initial),journal=room.snapshot();
 return {get state(){return room.record.state;},accept(actor,seq,intent){
  const command=op(actor,seq,intent),receipt=room.accept(command);assert.equal(receipt.outcome,'accepted',receipt.reason);
  journal=replay(journal,{op:command,receipt});assert.deepEqual(journal,room.snapshot());
  room=new Room(null,JSON.parse(JSON.stringify(room.snapshot())));assert.deepEqual(room.accept(command),receipt);return room.record.state;
 }};
}
const visible=(state,container='doc')=>{const v=documentView(state);return v.node(container).children.map(id=>({id,type:v.node(id).type,text:v.text(id).map(a=>a.char).join('')}));};
for(const delayed of [false,true]) for(const typed of [false,true]) {
 test(`captured exterior cut survives split/conversion Undo and independent contribution (delayed=${delayed}, typed=${typed})`,()=>{
  const h=setup(), anchor=documentView(h.state).gapAt('b',3);
  h.accept('splitter',1,planEnter(h.state,captureRange(h.state,{block:'b',offset:2},{block:'b',offset:2}),op('splitter',1)).intent);
  h.accept('converter',1,planConversion(h.state,previewConversion(h.state,'doc',['b'],'code'),op('converter',1)).intent);
  const intent=planAdjacentParagraph(h.state,'b',op('author',1),{side:'after'}).intent;
  assert.ok(intent.sourceEdge.cut);
  if(!delayed)h.accept('author',1,intent);
  h.accept('converter',2,{kind:'undo',target:'converter:boundary-gate:1'});
  h.accept('splitter',2,{kind:'undo',target:'splitter:boundary-gate:1'});
  if(delayed){assert.deepEqual(visible(h.state).map(n=>n.text),['Beta']);h.accept('author',1,intent);}
  const paragraph='author:boundary-gate:1:paragraph';
  assert.deepEqual(visible(h.state).map(n=>n.text),['Be','','ta']);
  if(typed)h.accept('typist',1,{kind:'insert',at:documentView(h.state).gapAt(paragraph,0),text:'peer'});
  h.accept('author',2,{kind:'undo',target:'author:boundary-gate:1'});
  assert.deepEqual(visible(h.state).map(n=>n.text),typed?['Be','peer','ta']:['Beta']);
  if(typed){h.accept('typist',2,{kind:'undo',target:'typist:boundary-gate:1'});assert.deepEqual(visible(h.state).map(n=>n.text),['Beta']);}
  h.accept('author',3,{kind:'undo',target:'author:boundary-gate:2'});
  assert.deepEqual(visible(h.state).map(n=>n.text),['Be','','ta']);
  const v=documentView(h.state),p=v.resolveGap(anchor);assert.equal(v.text(p.block)[p.offset].char,'a');
 });
}
for(const order of [ ['splitter','converter','author'],['converter','splitter','author'],['author','splitter','converter'],['author','converter','splitter'],['splitter','author','converter'],['converter','author','splitter'] ]) {
 test(`outer source edge survives independent Undo/Redo order ${order}`,()=>{
  const h=setup(),anchor=documentView(h.state).gapAt('b',3);
  const split=planEnter(h.state,captureRange(h.state,{block:'b',offset:2},{block:'b',offset:2}),op('splitter',1)).intent;
  h.accept('converter',1,planConversion(h.state,previewConversion(h.state,'doc',['b'],'code'),op('converter',1)).intent);
  const insert=planAdjacentParagraph(h.state,'b',op('author',1),{side:'after'}).intent;
  h.accept('splitter',1,split);h.accept('author',1,insert);
  const expected = (active) => {
   const text=active.splitter?['Be','ta']:['Beta'];
   const lines=active.converter?[{type:'code',text:text.join('\n')}]:text.map(text=>({type:'paragraph',text}));
   if(active.author)lines.push({type:'paragraph',text:''});
   assert.deepEqual(visible(h.state).map(({type,text})=>({type,text})),lines);
   const v=documentView(h.state),p=v.resolveGap(anchor);assert.equal(v.text(p.block)[p.offset].char,'a');
  };
  const active={splitter:true,converter:true,author:true};expected(active);
  for(const actor of order){h.accept(actor,2,{kind:'undo',target:actor+':boundary-gate:1'});active[actor]=false;expected(active);}
  for(const actor of order.toReversed()){h.accept(actor,3,{kind:'undo',target:actor+':boundary-gate:2'});active[actor]=true;expected(active);}
 });
}

for(const side of ['before','after'])test(`same retained exterior has stable sibling order despite different captured leaf IDs (${side})`,()=>{
 const h=setup(),split=planEnter(h.state,captureRange(h.state,{block:'b',offset:2},{block:'b',offset:2}),op('splitter',1)).intent;h.accept('converter',1,planConversion(h.state,previewConversion(h.state,'doc',['b'],'code'),op('converter',1)).intent);
 const first=planAdjacentParagraph(h.state,'b',op('first',1),{side}).intent;
 h.accept('splitter',1,split);
 const second=planAdjacentParagraph(h.state,'b',op('second',1),{side}).intent;
 if(side==='after')assert.notEqual(first.block,second.block);
 assert.deepEqual(first.sourceEdge,second.sourceEdge);
 h.accept('first',1,first);h.accept('second',1,second);
 const expected=visible(h.state);h.accept('first',2,{kind:'undo',target:'first:boundary-gate:1'});h.accept('first',3,{kind:'undo',target:'first:boundary-gate:2'});assert.deepEqual(visible(h.state),expected);
 h.accept('second',2,{kind:'undo',target:'second:boundary-gate:1'});h.accept('second',3,{kind:'undo',target:'second:boundary-gate:2'});assert.deepEqual(visible(h.state),expected);
});
for(const action of ['clear','table'])test(`retained fence ownership survives cell ${action} and its Undo`,()=>{
 const h=setup('cell');h.accept('splitter',1,planEnter(h.state,captureRange(h.state,{block:'b',offset:2},{block:'b',offset:2}),op('splitter',1)).intent);
 h.accept('converter',1,planConversion(h.state,previewConversion(h.state,'cell',['b'],'code'),op('converter',1)).intent);
 h.accept('author',1,planAdjacentParagraph(h.state,'b',op('author',1),{side:'after'}).intent);
 const original=visible(h.state,'cell'),range=captureCellRange(h.state,'table','cell');
 const plan=action==='clear'?planClearCells(h.state,range,op('delete',1)):planTableDelete(h.state,range,op('delete',1),{preview:previewTableDelete(h.state,range,'table')});
 h.accept('delete',1,plan.intent);h.accept('delete',2,{kind:'undo',target:'delete:boundary-gate:1'});assert.deepEqual(visible(h.state,'cell'),original);
 h.accept('splitter',2,{kind:'undo',target:'splitter:boundary-gate:1'});h.accept('converter',2,{kind:'undo',target:'converter:boundary-gate:1'});
 h.accept('author',2,{kind:'undo',target:'author:boundary-gate:1'});assert.deepEqual(visible(h.state,'cell').map(n=>n.text),['Beta']);
});
for(const edge of [null,0,[],{source:'missing',cut:null},{source:'b',cut:'home'},{source:'b',cut:'missing'},{source:'b',cut:null,extra:true}])test(`malformed fence is rejected without changing content: ${JSON.stringify(edge)}`,()=>{
 const h=setup(),room=new Room(h.state),before=JSON.stringify(room.record.state);
 const receipt=room.accept(op('author',1,{kind:'insertAdjacentParagraph',block:'b',side:'after',sourceEdge:edge}));
 assert.equal(receipt.outcome,'rejected');assert.equal(JSON.stringify(room.record.state),before);assert.deepEqual(room.accept(op('author',1,{kind:'insertAdjacentParagraph',block:'b',side:'after',sourceEdge:edge})),receipt);
});
