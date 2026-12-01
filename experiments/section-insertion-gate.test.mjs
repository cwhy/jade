// SPDX-License-Identifier: MPL-2.0
// Original gate reproducer; broader regression coverage is in section-insertion.test.mjs.
// Run: node --test experiments/section-insertion-gate.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {seed} from '@cwhy/jade-core/model';
import {documentView} from '@cwhy/jade-core/document-read';
import {planListConversion,previewListConversion} from '@cwhy/jade-core/conversion';
import {planSectionMove,previewSectionMove,planAdjacentParagraph} from '@cwhy/jade-core/commands';
const op=actor=>({id:`${actor}:gate:1`,actor,stream:'gate',seq:1,epoch:1});
for(const cell of [false,true])test(`${cell?'cell':'doc'} insertion follows the moved visible section`,()=>{
 const nodes={
  doc:{id:'doc',type:'doc',live:true,children:['list']},
  list:{id:'list',type:'ordered_list',live:true,children:['item']},
  item:{id:'item',type:'list_item',live:true,children:['a','image','b']},
  a:{id:'a',type:'paragraph',live:true},b:{id:'b',type:'paragraph',live:true},
  image:{id:'image',type:'image',live:true,asset:'mock.png'},
 };
 if(cell){nodes.doc.children=['table'];Object.assign(nodes,{
  table:{id:'table',type:'table',live:true,children:['row']},
  row:{id:'row',type:'row',live:true,children:['cell']},
  cell:{id:'cell',type:'cell',live:true,children:['list']},
 });}
 const parent=cell?'cell':'doc';
 let state=seed(nodes,{a:[{text:'Example'}],b:[{text:'Details'}]});
 state=planListConversion(state,previewListConversion(state,parent,'list',{items:['item']}),op('author')).state;
 state=planSectionMove(state,previewSectionMove(state,parent,'a','down'),op('mover')).state;
 state=planAdjacentParagraph(state,'a',op('peer')).state;
 assert.deepEqual(documentView(state).node(parent).children,['image','a','peer:gate:1:paragraph','b']);
});
