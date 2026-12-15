import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {buildStrategy} from '../scripts/build-strategy.js';
import {replayMatch} from '../src/strategy/index.js';

async function fixture(){
  const html=await buildStrategy();
  assert.doesNotMatch(html,/<link|<script[^>]*src=|^import /m);
  const js=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
  function elem(){return {value:'',children:[],offsetTop:0,setAttribute(){},append(...args){this.children.push(...args);},
    replaceChildren(...items){this.children=items;this.value=items[0]?.value??'';},
    get selectedOptions(){return this.children.filter(o=>o.value===this.value);}};}
  const ids=Object.fromEntries([...html.matchAll(/ id="([\w-]+)"/g)].map(m=>[m[1],elem()]));
  const document={getElementById:k=>ids[k],documentElement:{},createElement:elem};
  const context=vm.createContext({structuredClone,document,Option:class{constructor(text,value){Object.assign(this,{textContent:text,value});}},
    setTimeout:fn=>fn(),clearTimeout(){}});
  vm.runInContext(js,context);
  return {ids,get:s=>vm.runInContext(s,context)};
}

test('strategy demo keeps moves through language changes and supports replays in all games',async()=>{
  const {ids,get}=await fixture();
  ids.level.value='master';ids.level.onchange();
  for(const kind of ['count','chomp','nim','short']){
    ids.game.value=kind;ids.game.onchange();
    let left=40;
    while(!get('match.view().winner')&&--left){
      const buttons=node=>node?.onclick?[node]:(node?.children??[]).flatMap(buttons);
      const playable=[...buttons(ids.moves),...buttons(ids.board)].filter(b=>!b.disabled);
      assert.ok(playable.length);playable[0].onclick();
    }
    assert.ok(left>0);
    const record=get('match.record()');
    ids.language.onclick();
    assert.equal(ids.game.value,kind);assert.deepEqual(get('match.record()'),record);
    assert.equal(ids.question.hidden,false);assert.equal(ids.save.hidden,false);
    assert.equal(replayMatch(record).view().winner,get('match.view().winner'));
    if(kind==='short')assert.equal(ids.hint.hidden,true);
    else{
      assert.equal(ids.hint.hidden,false);
      for(let i=0;i<3;i++){ids.hint.onclick();assert.ok(ids.thought.textContent.length>4);}
      assert.equal(ids.hint.hidden,true);
      ids.retry.onclick();assert.equal(get('match.view().turn'),'student');
      assert.equal(ids.original.hidden,false);ids.original.onclick();
      assert.deepEqual(get('match.record()'),record);
    }
  }
});
