// SPDX-License-Identifier: MPL-2.0
import test from "node:test";
import assert from "node:assert/strict";
import { seed } from "@cwhy/jade-core/model";
import { apply } from "@cwhy/jade-core/admission";
import { documentView } from "@cwhy/jade-core/document-read";
import { captureBlockRange } from "@cwhy/jade-core/block-selection";
import {
  previewConversion,
  planConversion,
  previewListConversion,
  planListConversion,
} from "@cwhy/jade-core/conversion";
import { planDelete, previewCut, planCut } from "@cwhy/jade-core/commands";
const op = (actor, seq, intent) => ({
  id: `${actor}:s:${seq}`,
  actor,
  stream: "s",
  seq,
  epoch: 1,
  intent,
});
for (const attachment of [true]) test(`Converted list selection preserves unselected content; attachment=${attachment}`,()=>{
  const nodes={doc:{id:"doc",type:"doc",live:true,children:["list","tail"]},
    list:{id:"list",type:"ordered_list",live:true,children:["one","two","three"]},
    one:{id:"one",type:"list_item",live:true,children:["a"]},
    two:{id:"two",type:"list_item",live:true,children:attachment?["b","image","c"]:["b","c"]},
    three:{id:"three",type:"list_item",live:true,children:["d"]},
    image:{id:"image",type:"image",live:true,asset:"mock.png"},
    ...Object.fromEntries(["a","b","c","d","tail"].map(id=>[id,{id,type:"paragraph",live:true}]))};
  if(!attachment)delete nodes.image;
  const initial=seed(nodes,Object.fromEntries(["a","b","c","d","tail"].map(id=>[id,[{text:id}]])));
  const converted=planListConversion(initial,previewListConversion(initial,"doc","list",{items:["two"]}),op("C",1)).state;
  const before=documentView(converted),range=captureBlockRange(converted,"b");
  const deleted=planDelete(converted,range,"forward",op("A",1)).state;
  const view=documentView(deleted);
  assert.equal(view.node("a").type,before.node("a").type);
  assert.equal(view.node("d").type,before.node("d").type);
  assert.equal(view.text("d").map(a=>a.char).join(""),"d");
  if(attachment) {
    assert.equal(view.node("image").asset,"mock.png");
    assert.equal(view.node("c").type,"code");
    assert.equal(view.text("c").map(a=>a.char).join(""),"c");
  }
  const restored=apply(deleted,op("A",2,{kind:"undo",target:"A:s:1"}));
  assert.deepEqual(documentView(restored).order,before.order);
});
