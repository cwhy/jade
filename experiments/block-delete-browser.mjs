// SPDX-License-Identifier: MPL-2.0
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
if (!process.env.JADE_TEST_TOOLING || !process.env.JADE_CONSUMER)
  throw Error(
    "Set JADE_TEST_TOOLING and JADE_CONSUMER to installed package directories",
  );
const require = createRequire(process.env.JADE_TEST_TOOLING + "/package.json"),
  { build } = require("esbuild"),
  { chromium } = require("@playwright/test");
const source = process.env.JADE_CONSUMER,
  out = process.env.JADE_BROWSER_OUTPUT || "/tmp/jade-block-delete-browser";
await mkdir(out, { recursive: true });
const entry = String.raw`
import {seed} from '@cwhy/jade-core/model';import {documentView} from '@cwhy/jade-core/document-read';import {previewListConversion,planListConversion} from '@cwhy/jade-core/conversion';import {planAdjacentParagraph,planReplace,planEnter,planDelete,previewCut,planCut} from '@cwhy/jade-core/commands';import {Room} from '@cwhy/jade-collaboration/room';import {Client} from '@cwhy/jade-collaboration/client';import {createDocumentRenderer} from '@cwhy/jade-browser/renderer';import {bindSelectionController} from '@cwhy/jade-browser/controller';import {captureDOMRange,installDOMRange} from '@cwhy/jade-browser/dom-selection';
const root=document.querySelector('article'),notice=document.querySelector('#notice'),draw=createDocumentRenderer(root,{resolveAsset:()=> 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="220" height="80"><rect width="220" height="80" fill="#cce2db"/><text x="20" y="45">Mock image</text></svg>')});let client,room,controller,parent;window.clipboardMode='ok';window.payload=null;window.release=null;
const header=c=>({id:c.actor+':'+c.stream+':'+(c.seq+1),actor:c.actor,epoch:1,modelVersion:2});const render=()=>draw(client.state);
window.start=(p,interrupted=true)=>{controller?.dispose();parent=p;const nodes={doc:{id:'doc',type:'doc',live:true,children:['list','tail']},list:{id:'list',type:'ordered_list',live:true,children:['item']},item:{id:'item',type:'list_item',live:true,children:['p','image','code']},p:{id:'p',type:'paragraph',live:true},image:{id:'image',type:'image',live:true,asset:'mock.png',alt:'Mock image'},code:{id:'code',type:'code',live:true,language:'python'},tail:{id:'tail',type:'paragraph',live:true}};
if(p==='cell'){nodes.doc.children=['table'];Object.assign(nodes,{table:{id:'table',type:'table',live:true,children:['row']},row:{id:'row',type:'row',live:true,children:['cell']},cell:{id:'cell',type:'cell',live:true,colwidth:[720],children:['list','tail']}});}let state=seed(nodes,{p:[{text:'Example'}],code:[{text:'print("hello")\n'}],tail:[{text:'After list'}]});room=new Room(state);client=new Client('editor','browser',room.snapshot());
const accept=()=>{for(const op of client.pending){const receipt=room.accept(op);if(receipt.outcome!=='accepted')throw Error(receipt.reason);}client.receive(room.snapshot());};
if(interrupted){client.prepare(planListConversion(client.state,previewListConversion(client.state,parent,'list',{items:['item']}),header(client)).intent);accept();client.prepare(planAdjacentParagraph(client.state,'p',header(client),{side:'after'}).intent);accept();const id='editor:browser:2:paragraph';client.prepare({kind:'insert',at:documentView(client.state).gapAt(id,0),text:'Independent Notes'});accept();client.prepare({kind:'undo',target:'editor:browser:1'});accept();}
controller=bindSelectionController({root,client:()=>client,commit:accept,render,notice:s=>notice.textContent=s,writeClipboard:async payload=>{window.payload=payload;if(clipboardMode==='pending')return new Promise(r=>window.release=r);return clipboardMode==='ok';},commands:{replace:planReplace,enter:planEnter,delete:planDelete,previewCut,cut:planCut},domSelection:{captureDOMRange,installDOMRange}});render();notice.textContent='';window.payload=null;};
window.select=id=>controller.selectBlocks(id);window.snapshot=()=>{const v=documentView(client.state);return {revision:client.state.revision,texts:v.order.map(id=>v.text(id).map(a=>a.char).join('')),images:root.querySelectorAll('img').length,live:!!client.state.nodes.item.live,selection:root.dataset.selectionKind,notice:notice.textContent};};
window.peerEdit=()=>{const at=documentView(client.state).gapAt('p',3),r=room.accept({id:'peer:s:1',actor:'peer',stream:'s',seq:1,epoch:1,intent:{kind:'insert',at,text:' PEER '}});if(r.outcome!=='accepted')throw Error(r.reason);client.receive(room.snapshot());render();};
document.querySelector('#select').onclick=()=>select('item');start('doc');`;
const compiled = await build({
  stdin: { contents: entry, resolveDir: source },
  bundle: true,
  format: "esm",
  write: false,
});
const server = createServer((req, res) => {
  if (req.url === "/app.js") {
    res.setHeader("content-type", "text/javascript");
    res.end(compiled.outputFiles[0].text);
  } else
    res.end(
      '<!doctype html><meta charset="utf-8"><title>Whole-block Cut and Delete proof</title><style>body{font:18px/1.6 system-ui;margin:32px;color:#213c30}article{border:1px solid #bbb;padding:24px;max-width:850px}pre{background:#eef3f0;padding:12px}table{width:100%;table-layout:fixed}figure{margin:8px 0}img{max-width:100%}td{padding:18px;border:1px solid #bbb}[data-selected-block]{outline:2px solid #198561;background:#e4f4ea}#notice{min-height:1.6em;color:#a22}</style><h1>Whole-block Cut and Delete</h1><p>Mock rich item · independent Notes stay outside</p><button id="select">Select the whole item</button><p id="notice"></p><article contenteditable="true"></article><script type="module" src="/app.js"></script>',
    );
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({ headless: true }),
  results = [],
  errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1100, height: 900 },
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:" + server.address().port);
  for (const parent of ["doc", "cell"]) {
    for (const key of ["Backspace", "Delete"]) {
      await page.evaluate((p) => {
        start(p);
        select("item");
      }, parent);
      assert.ok(await page.locator("[data-selected-block]").count());
      await page.keyboard.press(key);
      let s = await page.evaluate(() => snapshot());
      assert.equal(s.live, false, JSON.stringify(s));
      assert.deepEqual(s.texts, ["Independent Notes", "After list"]);
      assert.equal(s.images, 0);
      await page.keyboard.press("Meta+z");
      s = await page.evaluate(() => snapshot());
      assert.equal(s.live, true, JSON.stringify(s));
      assert.deepEqual(s.texts, [
        "Example",
        "Independent Notes",
        'print("hello")\n',
        "After list",
      ]);
      await page.screenshot({
        path: out + "/" + parent + "-" + key + "-restored.png",
      });
      results.push(parent + " " + key + " + Undo");
    }
    for (const mode of ["fail", "ok", "stale"]) {
      await page.evaluate(
        ({ p, mode }) => {
          start(p);
          select("item");
          clipboardMode = mode === "stale" ? "pending" : mode;
        },
        { p: parent, mode },
      );
      await page.locator("article").dispatchEvent("cut");
      if (mode === "stale") {
        await page.waitForFunction(() => !!release);
        await page.evaluate(() => {
          peerEdit();
          release(true);
        });
      }
      await page.waitForFunction(
        () =>
          !document.querySelector("#notice").textContent.startsWith("Copying"),
      );
      const s = await page.evaluate(() => snapshot());
      assert.equal(s.live, mode !== "ok", JSON.stringify(s));
      const payload = await page.evaluate(() => payload);
      assert.ok(payload.mime.includes("slice"));
      assert.match(payload.plain, /Example/);
      assert.match(payload.html, /<pre>/);
      assert.doesNotMatch(payload.plain, /Independent Notes/);
      if (mode === "ok") {
        assert.deepEqual(s.texts, ["Independent Notes", "After list"]);
        await page.keyboard.press("Meta+z");
        assert.equal((await page.evaluate(() => snapshot())).live, true);
      }
      if (mode === "stale")
        assert.ok(s.texts.some((t) => t.includes(" PEER ")));
      results.push(parent + " clipboard " + mode);
    }
  }
  assert.deepEqual(errors, []);
  await writeFile(
    out + "/results.json",
    JSON.stringify({ results, errors }, null, 2),
  );
  console.log(JSON.stringify({ results, errors }, null, 2));
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
}
