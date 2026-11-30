// SPDX-License-Identifier: MPL-2.0
import {upgradeStorage} from '@cwhy/jade-core/storage';
import {captureCellRange} from '@cwhy/jade-core/table-selection';
import test from 'node:test';
import assert from 'node:assert/strict';
import {seed} from '@cwhy/jade-core/model';
import {documentView} from '@cwhy/jade-core/document-read';
import {previewListConversion,planListConversion} from '@cwhy/jade-core/conversion';
import {planAdjacentParagraph,planEnter,planClearCells,previewTableDelete,planTableDelete} from '@cwhy/jade-core/commands';
import {captureRange} from '@cwhy/jade-core/selection';
import {Room} from '@cwhy/jade-collaboration/room';
import {replay} from '@cwhy/jade-collaboration/replay';
const op=(actor,seq,intent)=>({id:`${actor}:projected:${seq}`,actor,stream:'projected',seq,epoch:1,modelVersion:2,intent});
function fixture(parent){
 const nodes={doc:{id:'doc',type:'doc',live:true,children:['list']},list:{id:'list',type:'ordered_list',live:true,order:1,children:['setup','example','verify']}},contents={};
 for(const id of ['setup','example','verify']){
  nodes[id]={id,type:'list_item',live:true,children:[id+'Text']};
  nodes[id+'Text']={id:id+'Text',type:'paragraph',live:true};contents[id+'Text']=[{text:id}];
 }
 if(parent==='cell'){
  nodes.doc.children=['table'];Object.assign(nodes,{table:{id:'table',type:'table',live:true,children:['row']},row:{id:'row',type:'row',live:true,children:['cell']},cell:{id:'cell',type:'cell',live:true,children:['list']}});
 }
 return seed(nodes,contents);
}
for(const parent of ['doc','cell'])for(const side of ['before','after'])test(`${parent}: insert ${side} a converted middle item in its visible container`,()=>{
 const initial=fixture(parent),room=new Room(initial);
 const conversion=op('author',1,planListConversion(initial,previewListConversion(initial,parent,'list',{items:['example']}),op('author',1)).intent);
 assert.equal(room.accept(conversion).outcome,'accepted');
 const converted=room.record.state,view=documentView(converted);
 assert.equal(view.node('exampleText').type,'code');assert.equal(view.parent('exampleText').id,parent);
 const command=op('peer',1,planAdjacentParagraph(converted,'exampleText',op('peer',1),{side}).intent);
 assert.equal(room.accept(command).outcome,'accepted');
 const next=documentView(room.record.state),created=command.id+':paragraph';
 assert.equal(next.parent(created).id,parent);assert.equal(next.node(created).type,'paragraph');
 const children=next.node(parent).children,index=children.indexOf('exampleText');
 assert.equal(children[index+(side==='after'?1:-1)],created);
 assert.equal(next.text('exampleText').map(a=>a.char).join(''),'example');
 assert.equal(next.listMarkers(children.at(-1))[0].number,3);
});

function describe(state,parent) {
 const view=documentView(state);
 return view.node(parent).children.map(id=>view.node(id).text?[view.node(id).type,view.text(id).map(a=>a.char).join('')]:['list',view.listMarkers(id).map(m=>m.number)]);
}
function authority(initial){
 let room=new Room(initial),journal=room.snapshot();
 return {get state(){return room.record.state},accept(command){
  const receipt=room.accept(command);assert.equal(receipt.outcome,'accepted',receipt.reason);
  journal=replay(journal,{op:command,receipt});assert.deepEqual(journal,room.snapshot());
  room=new Room(null,JSON.parse(JSON.stringify(room.snapshot())));assert.deepEqual(room.accept(command),receipt);
  return room.record.state;
 }};
}
for(const parent of ['doc','cell'])for(const side of ['before','after'])for(const late of [false,true])test(`${parent}/${side}: conversion Undo restores item while independent paragraph stays outside; late=${late}`,()=>{
 const h=authority(fixture(parent));
 h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,parent,'list',{items:['example']}),op('author',1)).intent));
 const birth=op('peer',1,planAdjacentParagraph(h.state,'exampleText',op('peer',1),{side}).intent),id=birth.id+':paragraph';
 if(late)h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));
 h.accept(birth);h.accept(op('typist',1,{kind:'insert',at:documentView(h.state).gapAt(id,0),text:'Notes'}));
 if(!late)h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));
 const restored=side==='after'?[['list',[1,2]],['paragraph','Notes'],['list',[3]]]:[['list',[1]],['paragraph','Notes'],['list',[2,3]]];
 assert.deepEqual(describe(h.state,parent),restored);
 h.accept(op('peer',2,{kind:'undo',target:birth.id}));assert.deepEqual(describe(h.state,parent),restored,'independent peer text keeps paragraph');
 h.accept(op('typist',2,{kind:'undo',target:'typist:projected:1'}));assert.deepEqual(describe(h.state,parent),[['list',[1,2,3]]]);
 h.accept(op('peer',3,{kind:'undo',target:'peer:projected:2'}));assert.deepEqual(describe(h.state,parent),restored.map(x=>x[0]==='paragraph'?['paragraph','']:x));
 h.accept(op('typist',3,{kind:'undo',target:'typist:projected:2'}));assert.deepEqual(describe(h.state,parent),restored);
 h.accept(op('author',3,{kind:'undo',target:'author:projected:2'}));
 assert.deepEqual(describe(h.state,parent),side==='after'?[['list',[1]],['code','example'],['paragraph','Notes'],['list',[3]]]:[['list',[1]],['paragraph','Notes'],['code','example'],['list',[3]]]);
});

for(const parent of ['doc','cell'])for(const early of [false,true])for(const order of [['author','peer','split'],['author','split','peer'],['peer','author','split'],['peer','split','author'],['split','author','peer'],['split','peer','author']])test(`${parent}: offline Enter early=${early}, independent Undo ${order}`,()=>{
 const initial=fixture(parent),h=authority(initial),original=documentView(initial),anchor=original.gapAt('exampleText',4);
 const split=op('split',1,planEnter(initial,captureRange(initial,{block:'exampleText',offset:2},{block:'exampleText',offset:2}),op('split',1)).intent);
 h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,parent,'list',{items:['example']}),op('author',1)).intent));
 const birth=op('peer',1,planAdjacentParagraph(h.state,'exampleText',op('peer',1),{side:'after'}).intent);
 for(const command of early?[split,birth]:[birth,split])h.accept(command);
 const active={author:true,peer:true,split:true};
 function expected(){
  const rows=active.author?[['list',[1]],['code',active.split?'ex\nample':'example']]:[['list',active.split?[1,2,3]:[1,2]]];
  if(active.peer)rows.push(['paragraph','']);
  const last=active.author||!active.split?3:4;
  rows.push(['list',[last]]);
  if(!active.author&&!active.peer)rows.splice(0,rows.length,['list',active.split?[1,2,3,4]:[1,2,3]]);
  assert.deepEqual(describe(h.state,parent),rows);
  const v=documentView(h.state),at=v.resolveGap(anchor);assert.equal(v.text(at.block)[at.offset].char,'p');
 }
 expected();
 for(const actor of order){h.accept(op(actor,2,{kind:'undo',target:`${actor}:projected:1`}));active[actor]=false;expected();}
 for(const actor of order.toReversed()){h.accept(op(actor,3,{kind:'undo',target:`${actor}:projected:2`}));active[actor]=true;expected();}
});
for(const parent of ['doc','cell'])test(`${parent}: independent paragraph descendants stay outside through conversion Undo`,()=>{
 const h=authority(fixture(parent));h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,parent,'list',{items:['example']}),op('author',1)).intent));
 h.accept(op('peer',1,planAdjacentParagraph(h.state,'exampleText',op('peer',1),{side:'after'}).intent));const id='peer:projected:1:paragraph';
 h.accept(op('writer',1,{kind:'insert',at:documentView(h.state).gapAt(id,0),text:'Notes'}));
 h.accept(op('writer',2,planEnter(h.state,captureRange(h.state,{block:id,offset:2},{block:id,offset:2}),op('writer',2)).intent));
 h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));
 assert.deepEqual(describe(h.state,parent),[['list',[1,2]],['paragraph','No'],['paragraph','tes'],['list',[3]]]);
 h.accept(op('peer',2,{kind:'undo',target:'peer:projected:1'}));assert.deepEqual(describe(h.state,parent),[['list',[1,2]],['paragraph','No'],['paragraph','tes'],['list',[3]]]);
 h.accept(op('writer',3,{kind:'undo',target:'writer:projected:2'}));assert.deepEqual(describe(h.state,parent),[['list',[1,2]],['paragraph','Notes'],['list',[3]]]);
 h.accept(op('writer',4,{kind:'undo',target:'writer:projected:1'}));assert.deepEqual(describe(h.state,parent),[['list',[1,2,3]]]);
});
for(const patch of [null,[],{}, {parent:'doc',scope:'list',conversion:'unknown'}, {parent:'list',scope:'list',conversion:'author:projected:1:section:0'}, {parent:'doc',scope:'wrong',conversion:'author:projected:1:section:0'}])test(`malformed container witness rejects atomically: ${JSON.stringify(patch)}`,()=>{
 const room=new Room(fixture('doc'));const s=room.record.state;
 room.accept(op('author',1,planListConversion(s,previewListConversion(s,'doc','list',{items:['example']}),op('author',1)).intent));
 const intent=planAdjacentParagraph(room.record.state,'exampleText',op('peer',1),{side:'after'}).intent;
 intent.containerEdge=patch;const before=room.record.state,result=room.accept(op('peer',1,intent));assert.equal(result.outcome,'rejected');assert.equal(room.record.state,before);
});
for(const action of ['clear','table'])test(`projected boundary survives cell ${action} and its Undo`,()=>{
 const h=authority(fixture('cell'));
 h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,'cell','list',{items:['example']}),op('author',1)).intent));
 h.accept(op('peer',1,planAdjacentParagraph(h.state,'exampleText',op('peer',1),{side:'after'}).intent));
 const before=describe(h.state,'cell'),range=captureCellRange(h.state,'table','cell');
 const plan=action==='clear'?planClearCells(h.state,range,op('delete',1)):planTableDelete(h.state,range,op('delete',1),{preview:previewTableDelete(h.state,range,'table')});
 h.accept(op('delete',1,plan.intent));h.accept(op('delete',2,{kind:'undo',target:'delete:projected:1'}));assert.deepEqual(describe(h.state,'cell'),before);
 h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));assert.deepEqual(describe(h.state,'cell'),[['list',[1,2]],['paragraph',''],['list',[3]]]);
});
for(const field of ['parent','scope','conversion'])test(`retained boundary rejects corrupted ${field} at validated storage boundary`,()=>{
 const room=new Room(fixture('doc'));let s=room.record.state;
 room.accept(op('author',1,planListConversion(s,previewListConversion(s,'doc','list',{items:['example']}),op('author',1)).intent));s=room.record.state;
 room.accept(op('peer',1,planAdjacentParagraph(s,'exampleText',op('peer',1),{side:'after'}).intent));
 const snapshot=JSON.parse(JSON.stringify(room.snapshot()));snapshot.state.creations['peer:projected:1'].boundary.containerEdge[field]='wrong';
 assert.throws(()=>upgradeStorage(snapshot.state),/container/i);
});
