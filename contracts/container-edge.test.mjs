// SPDX-License-Identifier: MPL-2.0
import {captureBodyContent,createBodyContent} from '@cwhy/jade-core/document-content';
import {upgradeStorage} from '@cwhy/jade-core/storage';
import {captureCellRange} from '@cwhy/jade-core/table-selection';
import test from 'node:test';
import assert from 'node:assert/strict';
import {seed} from '@cwhy/jade-core/model';
import {documentView} from '@cwhy/jade-core/document-read';
import {previewListConversion,planListConversion} from '@cwhy/jade-core/conversion';
import {planAdjacentParagraph,planInsertBlock,planEnter,planClearCells,previewTableDelete,planTableDelete} from '@cwhy/jade-core/commands';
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

function richFixture(parent,{nested=false,mixed=false}={}) {
 const base=fixture(parent),nodes=structuredClone(base.nodes);
 nodes.example.children=['exampleText','image','details'];
 nodes.image={id:'image',type:'image',live:true,asset:'mock.png'};
 nodes.details={id:'details',type:'paragraph',live:true};
 // Build a fresh seed: text IDs are assigned by seed, not copied replicas.
 for(const n of Object.values(nodes))delete n.text;
 if(mixed)nodes.example.markerBase='bullet_list';
 const contents={setupText:[{text:'setup'}],exampleText:[{text:'Example'}],details:[{text:'Details'}],verifyText:[{text:'verify'}]};
 if(nested){nodes.example.children=['exampleText','nested'];nodes.nested={id:'nested',type:'bullet_list',live:true,children:['nestedItem']};nodes.nestedItem={id:'nestedItem',type:'list_item',live:true,children:['nestedText','image','details']};nodes.nestedText={id:'nestedText',type:'paragraph',live:true};contents.nestedText=[{text:'Nested'}];}
 return seed(nodes,contents);
}
function richShape(state,parent){
 const v=documentView(state);
 function item(id){const n=v.node(id);return n.text?[n.type,v.text(id).map(a=>a.char).join('')]:n.type==='image'?['image',n.asset]:[n.type,...n.children.map(item)];}
 return v.node(parent).children.map(id=>{
  const n=v.node(id);return ['ordered_list','bullet_list'].includes(n.type)?['list',v.listMarkers(id).map(m=>[m.number??null,!!m.continuation]),...n.children.map(item)]:item(id);
 });
}
for(const parent of ['doc','cell'])for(const late of [false,true])test(`${parent}: interior Notes keeps its position and an unnumbered item continuation; late=${late}`,()=>{
 const h=authority(richFixture(parent)),original=h.state.nodes.example.children,anchor=documentView(h.state).gapAt('details',3);
 h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,parent,'list',{items:['example']}),op('author',1)).intent));
 const birth=op('peer',1,planAdjacentParagraph(h.state,'exampleText',op('peer',1),{side:'after'}).intent),id=birth.id+':paragraph';
 if(late)h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));
 h.accept(birth);h.accept(op('peer',2,{kind:'insert',at:documentView(h.state).gapAt(id,0),text:'Notes'}));
 if(!late)h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));
 const expected=[['list',[[1,false],[2,false]],['list_item',['paragraph','setup']],['list_item',['paragraph','Example']]],['paragraph','Notes'],['list',[[2,true],[3,false]],['list_item',['image','mock.png'],['paragraph','Details']],['list_item',['paragraph','verify']]]];
 assert.deepEqual(richShape(h.state,parent),expected);assert.deepEqual(h.state.nodes.example.children,original,'projection must not split stored ownership');
 const point=documentView(h.state).resolveGap(anchor);assert.equal(point.block,'details');assert.equal(point.offset,3);
 h.accept(op('writer',1,{kind:'insert',at:anchor,text:'!'}));expected[2][2][2][1]='Det!ails';assert.deepEqual(richShape(h.state,parent),expected);
 h.accept(op('writer',2,{kind:'undo',target:'writer:projected:1'}));expected[2][2][2][1]='Details';
 h.accept(op('author',3,{kind:'undo',target:'author:projected:2'}));assert.deepEqual(documentView(h.state).node(parent).children.slice(1,-1),['exampleText',id,'image','details']);
 h.accept(op('author',4,{kind:'undo',target:'author:projected:3'}));assert.deepEqual(richShape(h.state,parent),expected);
 h.accept(op('peer',3,{kind:'undo',target:'peer:projected:2'}));h.accept(op('peer',4,{kind:'undo',target:birth.id}));assert.equal(documentView(h.state).node(parent).children.length,1,'no placement: restore a single list');
 h.accept(op('peer',5,{kind:'undo',target:'peer:projected:4'}));h.accept(op('peer',6,{kind:'undo',target:'peer:projected:3'}));assert.deepEqual(richShape(h.state,parent),expected);
});
for(const parent of ['doc','cell'])test(`${parent}: code inserted below interior Notes remains in its placement cluster`,()=>{
 const h=authority(richFixture(parent));h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,parent,'list',{items:['example']}),op('author',1)).intent));
 h.accept(op('peer',1,planAdjacentParagraph(h.state,'exampleText',op('peer',1),{side:'after'}).intent));const id='peer:projected:1:paragraph';
 h.accept(op('peer',2,{kind:'insert',at:documentView(h.state).gapAt(id,0),text:'Notes'}));
 h.accept(op('peer',3,planInsertBlock(h.state,captureRange(h.state,{block:id,offset:3},{block:id,offset:3}),op('peer',3),{type:'code'}).intent));
 const code=documentView(h.state).node(parent).children.find(x=>x!=='exampleText'&&x!=='details'&&documentView(h.state).node(x).type==='code');assert.ok(code);
 h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));const children=documentView(h.state).node(parent).children;assert.equal(children.indexOf(code),children.indexOf(id)+1);assert.equal(children.indexOf(code),2);
 h.accept(op('peer',4,{kind:'undo',target:'peer:projected:3'}));assert.equal(documentView(h.state).node(parent).children.length,3);
 h.accept(op('peer',5,{kind:'undo',target:'peer:projected:4'}));assert.equal(documentView(h.state).node(parent).children[2],code);
});
for(const parent of ['doc','cell'])test(`${parent}: nested item fragments keep depth and suppress only continued markers`,()=>{
 const h=authority(richFixture(parent,{nested:true}));h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,parent,'list',{items:['example']}),op('author',1)).intent));
 h.accept(op('peer',1,planAdjacentParagraph(h.state,'exampleText',op('peer',1),{side:'after'}).intent));
 h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));
 const v=documentView(h.state),runs=v.node(parent).children;
 assert.deepEqual(v.listMarkers(runs[0]).map(m=>[m.number,!!m.continuation]),[[1,false],[2,false]]);
 assert.deepEqual(v.listMarkers(runs[2]).map(m=>[m.number,!!m.continuation]),[[2,true],[3,false]]);
 const continuation=v.node(v.node(runs[2]).children[0]);const nested=v.node(continuation.children[0]);
 assert.equal(nested.type,'bullet_list');assert.equal(v.listMarkers(nested.id)[0].continuation,true);
 assert.deepEqual(v.node(nested.children[0]).children,['image','details']);
});
for(const parent of ['doc','cell'])test(`${parent}: Enter inside restored item continuation preserves the independent paragraph`,()=>{
 const h=authority(richFixture(parent));h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,parent,'list',{items:['example']}),op('author',1)).intent));
 h.accept(op('peer',1,planAdjacentParagraph(h.state,'exampleText',op('peer',1),{side:'after'}).intent));
 h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));const before=richShape(h.state,parent);
 h.accept(op('writer',1,planEnter(h.state,captureRange(h.state,{block:'details',offset:3},{block:'details',offset:3}),op('writer',1)).intent));
 const v=documentView(h.state);assert.equal(v.node(parent).children[1],'peer:projected:1:paragraph');
 assert.equal(v.text('details').map(a=>a.char).join(''),'Det');
 assert.equal(v.order.map(id=>v.text(id).map(a=>a.char).join('')).join('|'),'setup|Example||Det|ails|verify');
 h.accept(op('writer',2,{kind:'undo',target:'writer:projected:1'}));assert.deepEqual(richShape(h.state,parent),before);
});

for(const parent of ['doc','cell'])test(`${parent}: Make a copy preserves interrupted item continuation without an extra marker`,()=>{
 const h=authority(richFixture(parent));h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,parent,'list',{items:['example']}),op('author',1)).intent));
 h.accept(op('peer',1,planAdjacentParagraph(h.state,'exampleText',op('peer',1),{side:'after'}).intent));
 h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));
 const copied=createBodyContent(captureBodyContent(h.state),{namespace:'copy'});
 assert.deepEqual(richShape(copied.state,copied.mapping[parent]),richShape(h.state,parent));
});
function interrupted(parent,nested=false){
 const h=authority(richFixture(parent,{nested}));
 h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,parent,'list',{items:['example']}),op('author',1)).intent));
 h.accept(op('peer',1,planAdjacentParagraph(h.state,'exampleText',op('peer',1),{side:'after'}).intent));
 h.accept(op('peer',2,{kind:'insert',at:documentView(h.state).gapAt('peer:projected:1:paragraph',0),text:'Notes'}));
 h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));return h;
}
for(const parent of ['doc','cell'])for(const nested of [false,true])test(`${parent}: copied continuation has fresh shared ownership across repeated copies, nested=${nested}`,()=>{
 let h=interrupted(parent,nested),s=h.state,p=parent;
 const expected=richShape(s,p);
 for(let generation=0;generation<3;generation++){
  const body=captureBodyContent(s);assert.equal(body.version,2);
  const copy=createBodyContent(body,{namespace:'generation'+generation});
  p=copy.mapping[p];s=copy.state;
  assert.deepEqual(richShape(s,p),expected);
  assert.deepEqual(s.effects,{});assert.deepEqual(s.creations,{});assert.deepEqual(s.listFamilies,{});
  assert.equal(s.revision,0);
  for(const n of Object.values(s.nodes))if(n.type==='list_item')assert.equal(s.nodes[n.children[0]].type,'paragraph','owning item keeps its first paragraph');
  assert.deepEqual(upgradeStorage(JSON.parse(JSON.stringify(s))),s);
 }
});
for(const parent of ['doc','cell'])test(`${parent}: editing copied Notes and continuation preserves placements and independent Undo`,()=>{
 const original=interrupted(parent),copy=createBodyContent(captureBodyContent(original.state),{namespace:'editable'}),h=authority(copy.state),p=copy.mapping[parent],details=copy.mapping.details,notes=copy.mapping['peer:projected:1:paragraph'];
 const expected=richShape(h.state,p),anchor=documentView(h.state).gapAt(details,4);
 h.accept(op('A',1,planEnter(h.state,captureRange(h.state,{block:details,offset:3},{block:details,offset:3}),op('A',1)).intent));
 h.accept(op('B',1,{kind:'insert',at:anchor,text:'!'}));
 h.accept(op('A',2,{kind:'undo',target:'A:projected:1'}));assert.equal(documentView(h.state).text(details).map(a=>a.char).join(''),'Deta!ils');
 h.accept(op('B',2,{kind:'undo',target:'B:projected:1'}));assert.deepEqual(richShape(h.state,p),expected);
 h.accept(op('C',1,planEnter(h.state,captureRange(h.state,{block:notes,offset:2},{block:notes,offset:2}),op('C',1)).intent));
 assert.deepEqual(documentView(h.state).node(p).children.slice(1,3).map(id=>documentView(h.state).text(id).map(a=>a.char).join('')),['No','tes']);
 h.accept(op('C',2,{kind:'undo',target:'C:projected:1'}));assert.deepEqual(richShape(h.state,p),expected);
 h.accept(op('C',3,planInsertBlock(h.state,captureRange(h.state,{block:notes,offset:2},{block:notes,offset:2}),op('C',3),{type:'code'}).intent));
 assert.equal(documentView(h.state).node(documentView(h.state).node(p).children[2]).type,'code');
 h.accept(op('C',4,{kind:'undo',target:'C:projected:3'}));assert.deepEqual(richShape(h.state,p),expected);
});
for(const parent of ['doc','cell'])for(const reverse of [false,true])test(`${parent}: continuation Enter and peer insert settle in either order after copying; reverse=${reverse}`,()=>{
 const original=interrupted(parent),copy=createBodyContent(captureBodyContent(original.state),{namespace:'offline'}),h=authority(copy.state),s=h.state,d=copy.mapping.details,p=copy.mapping[parent];
 const enter=op('A',1,planEnter(s,captureRange(s,{block:d,offset:3},{block:d,offset:3}),op('A',1)).intent),insert=op('B',1,{kind:'insert',at:documentView(s).gapAt(d,4),text:'中'});
 for(const command of reverse?[insert,enter]:[enter,insert])h.accept(command);
 const v=documentView(h.state);assert.equal(v.order.map(id=>v.text(id).map(a=>a.char).join('')).join('|'),'setup|Example|Notes|Det|a中ils|verify');
 h.accept(op('A',2,{kind:'undo',target:enter.id}));assert.equal(documentView(h.state).text(d).map(a=>a.char).join(''),'Deta中ils');
 h.accept(op('B',2,{kind:'undo',target:insert.id}));assert.deepEqual(richShape(h.state,p),richShape(s,p));
});
for(const bad of ['unknown','self','wrong-type','cross-container'])test(`portable continuation rejects ${bad} ownership`,()=>{
 const body=structuredClone(captureBodyContent(interrupted('doc').state)),runs=body.root.children,fragment=runs[2].children[0];
 fragment.continuationOf=bad==='unknown'?'missing':bad==='self'?fragment.sourceId:bad==='wrong-type'?runs[1].sourceId:runs[0].children[0].sourceId;
 assert.throws(()=>createBodyContent(body,{namespace:'invalid'}),/continuation|semantics|paragraph|container/i);
});
for(const parent of ['doc','cell'])test(`${parent}: multiple interruptions survive copy and separate placement edits`,()=>{
 const h=authority(richFixture(parent));h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,parent,'list',{items:['example']}),op('author',1)).intent));
 h.accept(op('A',1,planAdjacentParagraph(h.state,'exampleText',op('A',1),{side:'after'}).intent));
 h.accept(op('B',1,planAdjacentParagraph(h.state,'details',op('B',1),{side:'before'}).intent));
 for(const actor of ['A','B'])h.accept(op(actor,2,{kind:'insert',at:documentView(h.state).gapAt(actor+':projected:1:paragraph',0),text:actor+' Notes'}));
 h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));
 const copy=createBodyContent(captureBodyContent(h.state),{namespace:'multiple'});assert.deepEqual(richShape(copy.state,copy.mapping[parent]),richShape(h.state,parent));
 const c=authority(copy.state),p=copy.mapping[parent],a=copy.mapping['A:projected:1:paragraph'];
 const before=richShape(c.state,p);
 c.accept(op('C',1,planEnter(c.state,captureRange(c.state,{block:a,offset:1},{block:a,offset:1}),op('C',1)).intent));
 c.accept(op('C',2,{kind:'undo',target:'C:projected:1'}));assert.deepEqual(richShape(c.state,p),before);
});
for(const action of ['clear','table'])test(`copied continuation layout survives ${action} and Undo`,()=>{
 const s=interrupted('cell').state,copy=createBodyContent(captureBodyContent(s),{namespace:'clearcopy'}),h=authority(copy.state),cell=copy.mapping.cell,table=copy.mapping.table,before=richShape(h.state,cell),range=captureCellRange(h.state,table,cell);
 const plan=action==='clear'?planClearCells(h.state,range,op('delete',1)):planTableDelete(h.state,range,op('delete',1),{preview:previewTableDelete(h.state,range,'table')});
 h.accept(op('delete',1,plan.intent));h.accept(op('delete',2,{kind:'undo',target:'delete:projected:1'}));assert.deepEqual(richShape(h.state,cell),before);
});

for(const parent of ['doc','cell'])test(`${parent}: interrupted item copy preserves mixed marker styles`,()=>{
 const h=authority(richFixture(parent,{mixed:true}));h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,parent,'list',{items:['example']}),op('author',1)).intent));
 h.accept(op('peer',1,planAdjacentParagraph(h.state,'exampleText',op('peer',1)).intent));h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));
 const copy=createBodyContent(captureBodyContent(h.state),{namespace:'mixed'});assert.deepEqual(richShape(copy.state,copy.mapping[parent]),richShape(h.state,parent));
});
for(const parent of ['doc','cell'])test(`${parent}: continuation copy preserves numbering across another actively converted item`,()=>{
 const initial=richFixture(parent),nodes=structuredClone(initial.nodes);for(const n of Object.values(nodes))delete n.text;
 nodes.list.children.splice(2,0,'other');nodes.other={id:'other',type:'list_item',live:true,children:['otherText']};nodes.otherText={id:'otherText',type:'paragraph',live:true};
 const h=authority(seed(nodes,{setupText:[{text:'setup'}],exampleText:[{text:'Example'}],details:[{text:'Details'}],otherText:[{text:'Other'}],verifyText:[{text:'verify'}]}));
 h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,parent,'list',{items:['example']}),op('author',1)).intent));
 h.accept(op('peer',1,planAdjacentParagraph(h.state,'exampleText',op('peer',1)).intent));h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));
 h.accept(op('B',1,planListConversion(h.state,previewListConversion(h.state,parent,'list',{items:['other']}),op('B',1)).intent));
 const copy=createBodyContent(captureBodyContent(h.state),{namespace:'number-gap'});assert.deepEqual(richShape(copy.state,copy.mapping[parent]),richShape(h.state,parent));
});
for(const parent of ['doc','cell'])test(`${parent}: code inserted in a copied continuation exits into the same logical item`,()=>{
 const copy=createBodyContent(captureBodyContent(interrupted(parent).state),{namespace:'code-exit'}),h=authority(copy.state),d=copy.mapping.details;
 h.accept(op('A',1,planInsertBlock(h.state,captureRange(h.state,{block:d,offset:3},{block:d,offset:3}),op('A',1),{type:'code'}).intent));
 const code='A:projected:1:code';h.accept(op('B',1,planAdjacentParagraph(h.state,code,op('B',1)).intent));
 const paragraph='B:projected:1:paragraph',owner=Object.values(h.state.nodes).find(n=>n.children?.includes(d));
 assert.equal(owner.type,'list_item');assert.ok(owner.children.includes(code));assert.ok(owner.children.includes(paragraph));
 assert.equal(documentView(h.state).parent(paragraph).sourceContainer,owner.id);
 h.accept(op('B',2,{kind:'undo',target:'B:projected:1'}));h.accept(op('A',2,{kind:'undo',target:'A:projected:1'}));
 assert.deepEqual(richShape(h.state,copy.mapping[parent]),richShape(copy.state,copy.mapping[parent]));
});
for(const parent of ['doc','cell'])test(`${parent}: empty copied continuation exits the item and preserves peer text through independent Undo`,()=>{
 const copy=createBodyContent(captureBodyContent(interrupted(parent).state),{namespace:'empty-exit'}),h=authority(copy.state),d=copy.mapping.details,p=copy.mapping[parent];
 h.accept(op('A',1,planEnter(h.state,captureRange(h.state,{block:d,offset:7},{block:d,offset:7}),op('A',1)).intent));
 const tail=documentView(h.state).order.find(id=>id!==d&&documentView(h.state).text(id).length===0);
 assert.ok(tail);h.accept(op('B',1,planEnter(h.state,captureRange(h.state,{block:tail,offset:0},{block:tail,offset:0}),op('B',1)).intent));
 assert.equal(documentView(h.state).parent(tail).id,p,'empty continuation must become an outside Body paragraph');
 h.accept(op('C',1,{kind:'insert',at:documentView(h.state).gapAt(tail,0),text:'Peer'}));
 h.accept(op('A',2,{kind:'undo',target:'A:projected:1'}));assert.equal(documentView(h.state).parent(tail).id,p);
 h.accept(op('B',2,{kind:'undo',target:'B:projected:1'}));assert.ok(documentView(h.state).order.some(id=>documentView(h.state).text(id).map(a=>a.char).join('').includes('Peer')));
 h.accept(op('C',2,{kind:'undo',target:'C:projected:1'}));assert.deepEqual(richShape(h.state,p),richShape(copy.state,p));
});
for(const parent of ['doc','cell'])for(const order of [['A','B','C'],['A','C','B'],['B','A','C'],['B','C','A'],['C','A','B'],['C','B','A']])test(`${parent}: baseline continuation exit independent Undo/Redo order ${order}`,()=>{
 const copy=createBodyContent(captureBodyContent(interrupted(parent).state),{namespace:'exit-orders'}),h=authority(copy.state),p=copy.mapping[parent],d=copy.mapping.details;
 h.accept(op('A',1,planEnter(h.state,captureRange(h.state,{block:d,offset:7},{block:d,offset:7}),op('A',1)).intent));
 const tail=documentView(h.state).order.find(id=>id!==d&&documentView(h.state).text(id).length===0);
 h.accept(op('B',1,planEnter(h.state,captureRange(h.state,{block:tail,offset:0},{block:tail,offset:0}),op('B',1)).intent));
 h.accept(op('C',1,{kind:'insert',at:documentView(h.state).gapAt(tail,0),text:'Peer'}));
 const full=richShape(h.state,p);assert.equal(full.at(-1)[1][0][0],3,'exit preserves following numbering');
 for(const actor of order){h.accept(op(actor,2,{kind:'undo',target:`${actor}:projected:1`}));}
 assert.deepEqual(richShape(h.state,p),richShape(copy.state,p));
 for(const actor of order.toReversed()){h.accept(op(actor,3,{kind:'undo',target:`${actor}:projected:2`}));}
 assert.deepEqual(richShape(h.state,p),full);
});
function movingFixture(parent){
 const initial=richFixture(parent),nodes=structuredClone(initial.nodes),contents={};
 const v=documentView(initial);for(const id of v.order)contents[id]=[{text:v.text(id).map(a=>a.char).join('')}];for(const n of Object.values(nodes))delete n.text;
 nodes[parent].children.push('destination');Object.assign(nodes,{destination:{id:'destination',type:'ordered_list',live:true,order:10,children:['destItem']},destItem:{id:'destItem',type:'list_item',live:true,children:['destText']},destText:{id:'destText',type:'paragraph',live:true}});contents.destText=[{text:'Target'}];
 return seed(nodes,contents);
}
// December 1: independent Body content stays at the old slot when its source
// item moves. This expectation must not be inferred from source-following views.
for(const parent of ['doc','cell'])for(const copied of [false,true])for(const destination of ['same','other'])test(`${parent}: Notes stays at its original slot when item moves ${destination}; copied=${copied}`,()=>{
 let h=authority(movingFixture(parent));h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,parent,'list',{items:['example']}),op('author',1)).intent));
 h.accept(op('peer',1,planAdjacentParagraph(h.state,'exampleText',op('peer',1)).intent));h.accept(op('peer',2,{kind:'insert',at:documentView(h.state).gapAt('peer:projected:1:paragraph',0),text:'Notes'}));h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));
 let p=parent,head='exampleText',notes='peer:projected:1:paragraph',target='destination';
 if(copied){const c=createBodyContent(captureBodyContent(h.state),{namespace:'stationary'});h=authority(c.state);p=c.mapping[p];head=c.mapping[head];notes=c.mapping[notes];target=c.mapping[target];}
 const item=Object.values(h.state.nodes).find(n=>n.type==='list_item'&&n.children.includes(head)),list=Object.values(h.state.nodes).find(n=>n.children?.includes(item.id)),before=richShape(h.state,p);
 const intent={kind:'treePlace',node:item.id,from:list.id,parent:destination==='same'?list.id:target,before:null,expected:item.placement??null};
 h.accept(op('move',1,{kind:'batch',intents:[intent]}));
 const view=documentView(h.state);assert.equal(view.parent(notes).id,p);
 assert.deepEqual(view.order.map(id=>view.text(id).map(a=>a.char).join('')),destination==='same'?['setup','Notes','verify','Example','Details','Target']:['setup','Notes','verify','Target','Example','Details']);
 h.accept(op('writer',1,{kind:'insert',at:view.gapAt(notes,5),text:'!'}));h.accept(op('move',2,{kind:'undo',target:'move:projected:1'}));
 h.accept(op('writer',2,{kind:'undo',target:'writer:projected:1'}));assert.deepEqual(richShape(h.state,p),before);
});

// A planned outside insertion must keep the same slot even if a source move
// reaches the authority first. Neither delivery order may lose a peer's text.
for(const parent of ['doc','cell'])for(const destination of ['same','other'])for(const side of ['before','after'])for(const late of [false,true])test(`${parent}/${side}/${destination}: independent insertion and item move commute; insertion late=${late}`,()=>{
 const h=authority(movingFixture(parent));
 h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,parent,'list',{items:['example']}),op('author',1)).intent));
 const birth=op('peer',1,planAdjacentParagraph(h.state,'exampleText',op('peer',1),{side}).intent),notes=birth.id+':paragraph';
 h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));
 const move=op('mover',1,{kind:'batch',intents:[{kind:'treePlace',node:'example',from:'list',parent:destination==='same'?'list':'destination',before:null,expected:h.state.nodes.example.placement??null}]});
 if(!late)h.accept(birth);
 h.accept(move);if(late)h.accept(birth);
 const v=documentView(h.state);h.accept(op('writer',1,{kind:'insert',at:v.gapAt(notes,0),text:'Notes'}));
 const text=s=>{const v=documentView(s);return v.order.map(id=>v.text(id).map(a=>a.char).join(''));};
 const moved=destination==='same'?['setup','Notes','verify','Example','Details','Target']:['setup','Notes','verify','Target','Example','Details'];assert.deepEqual(text(h.state),moved);
 const copied=createBodyContent(captureBodyContent(h.state),{namespace:'after-move'});assert.deepEqual(text(copied.state),moved);
 const anchor=documentView(h.state).gapAt(notes,3);
 h.accept(op('mover',2,{kind:'undo',target:move.id}));
 assert.deepEqual(text(h.state),side==='after'?['setup','Example','Notes','Details','verify','Target']:['setup','Notes','Example','Details','verify','Target']);
 h.accept(op('mover',3,{kind:'undo',target:'mover:projected:2'}));assert.deepEqual(text(h.state),moved);
 h.accept(op('writer',2,{kind:'insert',at:anchor,text:'!'}));assert.deepEqual(text(h.state),moved.map(t=>t==='Notes'?'Not!es':t));
});
for(const field of ['item','previous','next'])test(`stationary slot rejects corrupted ${field} without a partial edit`,()=>{
 const room=new Room(fixture('doc'));
 room.accept(op('author',1,planListConversion(room.record.state,previewListConversion(room.record.state,'doc','list',{items:['example']}),op('author',1)).intent));
 const intent=planAdjacentParagraph(room.record.state,'exampleText',op('peer',1)).intent;
 intent.containerEdge.slot[field]={id:'unknown',placement:null};const before=room.record.state;
 assert.equal(room.accept(op('peer',1,intent)).outcome,'rejected');assert.equal(room.record.state,before);
});
for(const copied of [false,true])test(`codec57 continuation gets a current stationary slot without mutating saved operations; copied=${copied}`,()=>{
 let s=interrupted('doc').state;if(copied)s=createBodyContent(captureBodyContent(s),{namespace:'legacy'}).state;
 const legacy=structuredClone(s);legacy.storageCodec=57;
 for(const r of Object.values(legacy.creations))if(r.boundary?.containerEdge)delete r.boundary.containerEdge.slot;
 for(const n of Object.values(legacy.nodes))for(const e of n.listInterruptions||[])delete e.slot;
 const bytes=JSON.stringify(legacy),h=authority(upgradeStorage(legacy));assert.equal(JSON.stringify(legacy),bytes);
 const v=documentView(h.state),head=v.order.find(id=>v.text(id).map(a=>a.char).join('')==='Example'),item=Object.values(h.state.nodes).find(n=>n.type==='list_item'&&n.children.includes(head)),list=Object.values(h.state.nodes).find(n=>n.children?.includes(item.id));
 h.accept(op('move',1,{kind:'batch',intents:[{kind:'treePlace',node:item.id,from:list.id,parent:list.id,before:null,expected:item.placement??null}]}));
 const moved=documentView(h.state);assert.deepEqual(moved.order.map(id=>moved.text(id).map(a=>a.char).join('')),['setup','Notes','verify','Example','Details']);
});
for(const copied of [false,true])test(`moving an interrupted item preserves the relative order of independent paragraphs; copied=${copied}`,()=>{
 let h=authority(richFixture('doc'));
 h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,'doc','list',{items:['example']}),op('author',1)).intent));
 for(const [actor,block,value] of [['first','details','End'],['second','exampleText','Near'],['third','exampleText','Nearest']]){
  h.accept(op(actor,1,planAdjacentParagraph(h.state,block,op(actor,1)).intent));h.accept(op(actor,2,{kind:'insert',at:documentView(h.state).gapAt(`${actor}:projected:1:paragraph`,0),text:value}));
 }
 h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));
 const texts=()=>{const v=documentView(h.state);return v.order.map(id=>v.text(id).map(a=>a.char).join(''));};
 assert.deepEqual(texts(),['setup','Example','Nearest','Near','Details','End','verify']);
 let item='example',list='list';if(copied){const c=createBodyContent(captureBodyContent(h.state),{namespace:'many-notes'});h=authority(c.state);item=Object.values(h.state.nodes).find(n=>n.type==='list_item'&&n.children.includes(c.mapping.exampleText)).id;list=Object.values(h.state.nodes).find(n=>n.children?.includes(item)).id;}
 h.accept(op('mover',1,{kind:'batch',intents:[{kind:'treePlace',node:item,from:list,parent:list,before:null,expected:h.state.nodes[item].placement??null}]}));
 assert.deepEqual(texts(),['setup','Nearest','Near','End','verify','Example','Details']);
 h.accept(op('mover',2,{kind:'undo',target:'mover:projected:1'}));assert.deepEqual(texts(),['setup','Example','Nearest','Near','Details','End','verify']);
});

// Independent Body content is not a child of the entire list either.
for(const parent of ['doc','cell'])for(const copied of [false,true])for(const destination of ['start','end'])test(`${parent}: whole-list move leaves Notes at its outer position; copied=${copied}/${destination}`,()=>{
 const s=richFixture(parent),nodes=structuredClone(s.nodes),contents={};
 for(const id of documentView(s).order)contents[id]=[{text:documentView(s).text(id).map(a=>a.char).join('')}];
 for(const n of Object.values(nodes))delete n.text;
 for(const [id,value] of [['lead','Before'],['tail','After']]){nodes[id]={id,type:'paragraph',live:true};contents[id]=[{text:value}];}
 nodes[parent].children=['lead','list','tail'];let h=authority(seed(nodes,contents));
 h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,parent,'list',{items:['example']}),op('author',1)).intent));
 h.accept(op('peer',1,planAdjacentParagraph(h.state,'exampleText',op('peer',1)).intent));h.accept(op('peer',2,{kind:'insert',at:documentView(h.state).gapAt('peer:projected:1:paragraph',0),text:'Notes'}));
 h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));
 let p=parent,list='list',lead='lead',notes='peer:projected:1:paragraph';
 if(copied){const c=createBodyContent(captureBodyContent(h.state),{namespace:'whole-list'});h=authority(c.state);p=c.mapping[p];lead=c.mapping[lead];notes=c.mapping[notes];list=Object.values(h.state.nodes).find(n=>n.type==='ordered_list'&&n.children.some(id=>h.state.nodes[id].children.includes(c.mapping.exampleText))).id;}
 const before=richShape(h.state,p),view=documentView(h.state),anchor=view.gapAt(notes,3);
 h.accept(op('move',1,{kind:'batch',intents:[{kind:'treePlace',node:list,from:p,parent:p,before:destination==='start'?lead:null,expected:h.state.nodes[list].placement??null}]}));
 const texts=()=>{const v=documentView(h.state);return v.order.map(id=>v.text(id).map(a=>a.char).join(''));};
 assert.deepEqual(texts(),destination==='start'?['setup','Example','Details','verify','Before','Notes','After']:['Before','Notes','After','setup','Example','Details','verify']);
 h.accept(op('writer',1,{kind:'insert',at:anchor,text:'!'}));h.accept(op('move',2,{kind:'undo',target:'move:projected:1'}));
 assert.ok(texts().includes('Not!es'));h.accept(op('writer',2,{kind:'undo',target:'writer:projected:1'}));assert.deepEqual(richShape(h.state,p),before);
});
for(const parent of ['doc','cell'])for(const side of ['before','after'])for(const late of [false,true])for(const cross of parent==='cell'?[false,true]:[false])test(`${parent}/${side}: whole-list move and late outside insertion commute; late=${late}/cross=${cross}`,()=>{
 const h=authority(movingFixture(parent));
 h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,parent,'list',{items:['example']}),op('author',1)).intent));
 const birth=op('peer',1,planAdjacentParagraph(h.state,'exampleText',op('peer',1),{side}).intent),notes=birth.id+':paragraph';
 h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));
 const move=op('mover',1,{kind:'batch',intents:[{kind:'treePlace',node:'list',from:parent,parent:cross?'doc':parent,before:null,expected:h.state.nodes.list.placement??null}]});
 if(!late)h.accept(birth);h.accept(move);if(late)h.accept(birth);
 h.accept(op('writer',1,{kind:'insert',at:documentView(h.state).gapAt(notes,0),text:'Notes'}));
 const texts=()=>{const v=documentView(h.state);return v.order.map(id=>v.text(id).map(a=>a.char).join(''));};
 const moved=['Notes','Target','setup','Example','Details','verify'];assert.deepEqual(texts(),moved);
 assert.equal(documentView(h.state).parent(notes).id,parent);
 const copied=createBodyContent(captureBodyContent(h.state),{namespace:'outer-moved'}),v=documentView(copied.state);assert.deepEqual(v.order.map(id=>v.text(id).map(a=>a.char).join('')),moved);
 h.accept(op('mover',2,{kind:'undo',target:move.id}));assert.deepEqual(texts(),side==='after'?['setup','Example','Notes','Details','verify','Target']:['setup','Notes','Example','Details','verify','Target']);
 h.accept(op('mover',3,{kind:'undo',target:'mover:projected:2'}));assert.deepEqual(texts(),moved);
});
for(const copied of [false,true])test(`codec58 load retains inner slot and establishes outer home; copied=${copied}`,()=>{
 let h=authority(movingFixture('doc'));
 h.accept(op('author',1,planListConversion(h.state,previewListConversion(h.state,'doc','list',{items:['example']}),op('author',1)).intent));
 h.accept(op('peer',1,planAdjacentParagraph(h.state,'exampleText',op('peer',1)).intent));h.accept(op('peer',2,{kind:'insert',at:documentView(h.state).gapAt('peer:projected:1:paragraph',0),text:'Notes'}));h.accept(op('author',2,{kind:'undo',target:'author:projected:1'}));
 let state=h.state;if(copied)state=createBodyContent(captureBodyContent(state),{namespace:'old-outer'}).state;
 const old=structuredClone(state);old.storageCodec=58;
 for(const r of Object.values(old.creations))if(r.boundary?.containerEdge?.slot)delete r.boundary.containerEdge.slot.home;
 for(const n of Object.values(old.nodes))for(const e of n.listInterruptions||[])delete e.slot.home;
 const bytes=JSON.stringify(old);h=authority(upgradeStorage(old));assert.equal(JSON.stringify(old),bytes);
 const v=documentView(h.state),head=v.order.find(id=>v.text(id).map(a=>a.char).join('')==='Example'),item=Object.values(h.state.nodes).find(n=>n.children?.includes(head)),list=Object.values(h.state.nodes).find(n=>n.children?.includes(item.id)),parent=Object.values(h.state.nodes).find(n=>n.children?.includes(list.id));
 h.accept(op('mover',1,{kind:'batch',intents:[{kind:'treePlace',node:list.id,from:parent.id,parent:parent.id,before:null,expected:list.placement??null}]}));const result=documentView(h.state);assert.deepEqual(result.order.map(id=>result.text(id).map(a=>a.char).join('')),['Notes','Target','setup','Example','Details','verify']);
});
for(const defect of ['parent','neighbor','duplicate'])test(`invalid outer ${defect} rejects atomically`,()=>{
 const room=new Room(movingFixture('doc'));room.accept(op('author',1,planListConversion(room.record.state,previewListConversion(room.record.state,'doc','list',{items:['example']}),op('author',1)).intent));
 const intent=planAdjacentParagraph(room.record.state,'exampleText',op('peer',1)).intent,home=intent.containerEdge.slot.home;
 if(defect==='parent')home.parent='list';else if(defect==='neighbor')home.next={id:'unknown',placement:null};else home.previous=structuredClone(home.next);
 const before=room.record.state;assert.equal(room.accept(op('peer',1,intent)).outcome,'rejected');assert.equal(room.record.state,before);
});
