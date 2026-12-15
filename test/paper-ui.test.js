import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {buildPaper} from '../scripts/build-paper.js';

// Exercise the shipped inline script with small event doubles. These tests do
// not measure CSS, touch hardware or actual browser rendering.
async function fixture(reduced=true){
  const html=await buildPaper();
  assert.doesNotMatch(html,/<link|<script[^>]*src=|^import /m);
  const js=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
  const element=()=>({dataset:{},style:{setProperty(){}},classList:{add(){},remove(){}},
    append(){},setAttribute(k,v){this[k]=v;},addEventListener(k,f){this[k]=f;},
    setPointerCapture(){},getScreenCTM(){return {inverse(){}};}});
  const ids=Object.fromEntries([...html.matchAll(/ id="([\w-]+)"/g)].map(m=>[m[1],element()]));
  const buttons=[...html.matchAll(/ data-(\w+)="([\w-]+)"/g)].map(([,k,v])=>({...element(),dataset:{[k]:v}}));
  const document={getElementById:k=>ids[k],createElement:element,querySelector:element,
    querySelectorAll:sel=>buttons.filter(b=>Object.hasOwn(b.dataset,sel.slice(6,-1)))};
  const pick=(k,v)=>buttons.find(b=>b.dataset[k]===v);
  ids.radius.value='15';ids.auto.checked=ids.snap.checked=true;
  let tick=0;
  const context=vm.createContext({document,matchMedia:()=>({matches:reduced}),
    DOMPoint:class {constructor(x,y){this.x=x;this.y=y;}matrixTransform(){return this;}},
    performance:{now:()=>tick},requestAnimationFrame:fn=>fn(tick+=120)});
  vm.runInContext(js,context);
  return {ids,pick,get:s=>vm.runInContext(s,context),settle:()=>new Promise(r=>setImmediate(r))};
}
test('standalone paper controls run three lessons with automatic unfolding and undo/redo',async()=>{
  const {ids,pick,get,settle}=await fixture(false);
  assert.match(ids.overlay.innerHTML,/url\(#hatch\)/);
  for(const [where,holes] of [['center',4],['edge',2],['corner',1]]){
    pick('location',where).onclick();assert.equal(ids.apply.textContent,'오려서 펼치기');
    ids.apply.onclick();await settle();
    assert.equal(get('sheet.creases.length'),0);
    assert.equal(get('paper.sheetArea(sheet)'),10000-112.5*holes);
    assert.doesNotMatch(ids.paper.innerHTML,/NaN|Infinity/);
    ids.undo.onclick();assert.equal(get('sheet.creases.length'),2);
    ids.redo.onclick();assert.equal(get('sheet.creases.length'),0);
  }
});
test('drag a line, switch sides, cut without auto-open and open manually',async()=>{
  const {ids,pick,get,settle}=await fixture();
  const e=(x,y)=>({button:0,pointerId:1,clientX:x,clientY:y,preventDefault(){}});
  ids.board.pointerdown(e(20,0));ids.board.pointerup(e(20,100));
  assert.equal(get('line[0][0]'),20);
  ids.flip.onclick();ids.apply.onclick();await settle();
  assert.equal(get('bounds(sheet).high[0]'),20);
  pick('mode','cut').onclick();ids.auto.checked=false;ids.auto.onchange();
  ids.apply.onclick();await settle();
  assert.equal(get('sheet.creases.length'),1);
  assert.ok(get('paper.sheetArea(sheet)')<10000);
  ids.once.onclick();await settle();
  assert.equal(get('sheet.creases.length'),0);
});
