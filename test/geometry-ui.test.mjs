import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
const html = readFileSync(new URL('../public/geometry/index.html', import.meta.url), 'utf8');
const source=html.match(/<script>([\s\S]*)<\/script>/)[1];
class El{
 constructor(){this.children=[];this.attrs={};this.value='';this.hidden=false;this.files=[];this.textContent=''}
 append(...e){this.children.push(...e)}
 replaceChildren(){this.children=[]}
 setAttribute(k,v){this.attrs[k]=v}
 removeAttribute(k){delete this[k];delete this.attrs[k]}
 getContext(){return new Proxy({}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})}
}
test('geometry topics, navigation, answer and private PDF selection',()=>{
 const map=new Map(), teachers=[new El(),new El()];
 const get=id=>{if(!map.has(id))map.set(id,new El());return map.get(id)};
 const revoked=[];const context={document:{getElementById:get,createElement:()=>new El(),querySelectorAll:()=>teachers},URL:{createObjectURL:()=> 'blob:local',revokeObjectURL:u=>revoked.push(u)}};
 vm.runInNewContext(source,context);
 assert.equal(get('list').children.length,40);
 assert.match(get('title').textContent,/피타고라스/);
 get('labControls').children[1].onclick();
 assert.match(get('labResult').textContent,/c² = 25/);
 get('show').onclick();assert.match(get('answer').textContent,/17cm/);assert.equal(get('answer').hidden,false);
 get('mode').onclick();assert.ok(teachers.every(e=>e.hidden));assert.equal(get('answer').hidden,true);
 get('mode').onclick();assert.ok(teachers.every(e=>!e.hidden));
 get('search').value='대칭이동';get('search').oninput();
 assert.equal(get('list').children.length,1);assert.match(get('title').textContent,/대칭이동/);
 get('labControls').children[4].onclick();assert.match(get('labResult').textContent,/넓이 4배/);
 get('pdf').files=[{name:'geometry.pdf',type:'application/pdf'}];get('pdf').onchange();assert.equal(get('openPdf').href,'blob:local#page=35');
 get('clearPdf').onclick();assert.equal(get('pdfControls').hidden,true);assert.deepEqual(revoked,['blob:local']);
 get('search').value='';get('search').oninput();get('group').value='32';get('group').onchange();assert.equal(get('list').children.length,3);
 get('next').onclick();assert.match(get('title').textContent,/중점/);
 get('group').value='';get('group').onchange();get('giftFilter').value='gifted';get('giftFilter').onchange();assert.equal(get('list').children.length,12);assert.equal(get('giftBadge').hidden,false);get('giftFilter').value='';get('giftFilter').onchange();get('group').value='32';get('group').onchange();get('level').value='확장';get('level').onchange();assert.equal(get('list').children.length,1);assert.match(get('title').textContent,/수직/);
});
