import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {shareDisks, sectorPath} from '../src/fraction-sharing/index.js';
import {buildFractionSharing} from '../scripts/build-fraction-sharing.js';

test('one equal slice per source, regrouping and reduction preserve all 45 amounts',()=>{
  for(let n=1;n<=9;n++) for(let d=2;d<=6;d++){
    const {wholes:w,left:r,reduced:s,pieces}=shareDisks(n,d);
    assert.equal(w*d+r,n);
    assert.equal(s.numerator*d,r*s.denominator);
    assert.ok(r<d && r>=0);
    for(let k=2;k<=s.denominator;k++)
      assert.ok(s.numerator%k || s.denominator%k);
    assert.deepEqual(pieces.map(p=>p.source), Array.from({length:n},(_,i)=>i));
    assert.equal(new Set(pieces.map(p=>p.group*d+p.slot)).size,n);
    assert.ok(pieces.every(p=>p.source===p.group*d+p.slot && p.slot<d));
    assert.doesNotMatch(sectorPath(d),/NaN|Infinity/);
  }
  assert.match(sectorPath(2),/50\.000000 97\.000000 Z/);
  assert.deepEqual(shareDisks(6,4).reduced,{numerator:1,denominator:2});
});

test('reject unsupported counts instead of drawing invalid circles',()=>{
  for(const pair of [[1,0],[3,1],[1,7],[0,2],[10,3],[NaN,2],[2,1.3],['2',4]])
    assert.throws(()=>shareDisks(...pair),RangeError);
  assert.throws(()=>sectorPath(0),RangeError);
});

// Run the shipped script in a minimal DOM double, independent of browser layout.
async function fixture(){
  const html=await buildFractionSharing();
  assert.doesNotMatch(html,/<link|<script[^>]*src=|^import |^export |\bfetch\(/m);
  const js=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
  const elements={};
  function create(id){
    const e={id,style:{setProperty(){}},dataset:{},classList:{add(){},remove(){}},
      querySelector(){return {style:{}};},children:[],
      focus(){},showModal(){this.open=true;},close(){this.open=false;},
      getBoundingClientRect(){return {width:id==='mat'?360:60,left:7,top:20,height:60};},
      setAttribute(k,v){this[k]=v;},removeAttribute(k){delete this[k];},
      set innerHTML(v){this.raw=v;this.children=[...v.matchAll(/ id="(\w+)"/g)].map(m=>create(m[1]));},
      get innerHTML(){return this.raw;}};
    elements[id]=e;
    return e;
  }
  for(const m of html.matchAll(/ id="(\w+)"/g)) create(m[1]);
  const presets=[...html.matchAll(/data-pair="(\d,\d)"/g)].map(m=>{
    const p=create(m[1]);p.dataset.pair=m[1];return p;
  });
  const document={getElementById:id=>elements[id],querySelectorAll:()=>presets};
  const ctx=vm.createContext({document,window:{addEventListener(){}}});
  vm.runInContext(js,ctx);
  return {ui:elements,get:s=>vm.runInContext(s,ctx)};
}

test('one at a time, undo, collect, retry without revealing the answer and regroup halves',async()=>{
  const {ui,get}=await fixture();
  assert.equal(ui.sources.children.length,5);
  ui.disk3.onclick();ui.disk3.onclick();assert.equal(get('selected.size'),1);
  ui.back.onclick();assert.equal(get('selected.size'),0);
  ui.disk1.onclick();ui.forward.onclick();ui.back.onclick();assert.equal(get('selected.size'),1);
  ui.forward.onclick();
  assert.equal(ui.options.hidden,false);
  ui.options.children.find(b=>b.id!=='option5').onclick();
  assert.match(ui.prompt.innerHTML,/다시/);assert.equal(get('stage'),1);
  ui.option5.onclick();assert.match(ui.prompt.innerHTML,/2분의 5/);
  ui.forward.onclick();assert.match(ui.prompt.innerHTML,/2분의 1/);
  assert.equal(ui.count.textContent,'원 2개 + 1조각');
  assert.equal(ui.step3.hidden,true);
  ui.reset.onclick();assert.equal(get('stage'),0);
});

test('45 settings, fraction reduction only when needed, undo and restart',async()=>{
  const {ui,get}=await fixture();
  for(let n=1;n<=9;n++) for(let d=2;d<=6;d++){
    ui.edit.onclick();ui.disks.value=n;ui.people.value=d;
    ui.change.onsubmit({preventDefault(){}});
    assert.equal(ui.settings.open,false);
    ui.forward.onclick();
    assert.ok(ui.options.children.some(b=>b.id==='option'+n));
    ui['option'+n].onclick();ui.forward.onclick();
    assert.equal(get('stage'),3);
    assert.doesNotMatch(ui.prompt.innerHTML,/undefined|NaN/);
    if(!ui.step3.hidden){
      ui.forward.onclick();assert.equal(get('stage'),4);
      if(n===6 && d===4) assert.match(ui.prompt.innerHTML,/4분의 2.*2분의 1/);
      ui.back.onclick();assert.equal(get('stage'),3);ui.forward.onclick();
    }
    ui.forward.onclick();assert.equal(get('stage'),0);
  }
  ui['6,4'].onclick();assert.equal(get('lesson.people'),4);
});
