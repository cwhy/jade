// Known failing qualification gate. Run explicitly with:
// node --test experiments/converted-code-boundary-gate.mjs
// Do not weaken these outcomes or count the passing UI suite as closing this gate.
import test from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '@cwhy/jade-core/model';
import { documentView } from '@cwhy/jade-core/document-read';
import { previewConversion, planConversion } from '@cwhy/jade-core/conversion';
import { captureRange } from '@cwhy/jade-core/selection';
import { planEnter, planAdjacentParagraph } from '@cwhy/jade-core/commands';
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
