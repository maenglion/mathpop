import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,replayMatch} from '../src/strategy/index.js';
import {rulesFor} from '../src/strategy/rules.js';

test('count variants and master moves agree with backward enumeration',()=>{
  for(const lastWins of [true,false])for(const max of [1,2,3,4])for(let target=2;target<=40;target++){
    const spec={kind:'count',target,max,lastWins},r=rulesFor(spec);
    const canWin=[];canWin[target]=!lastWins;
    for(let i=target-1;i>=0;i--){
      canWin[i]=canWin.slice(i+1,i+1+max).includes(false);
      assert.equal(r.winning(i),canWin[i]);
    }
    const g=createMatch(spec,{level:'master',first:'bot'});
    if(canWin[0])assert.equal(canWin[g.bot(()=>.4).state],false);
  }
});
test('first player at 29 cannot force victory, basic 31 starts with 2',()=>{
  for(const [target,max,lastWins,move] of [[29,3,false,0],[31,3,false,2],[31,4,false,0],[31,3,true,3]]){
    const r=rulesFor({kind:'count',target,max,lastWins});
    assert.equal(r.winning(0),move>0);
    if(move)assert.equal(createMatch(r.spec,{first:'bot',level:'master'}).bot().state,move);
  }
});
test('beginner probabilities only apply where both ordinary alternatives and winning moves exist',()=>{
  const play=(rate,random,level='beginner')=>createMatch({kind:'count'},{first:'bot',level,slipRate:rate}).bot(()=>random).state;
  assert.equal(play(.35,.35),2);assert.notEqual(play(.35,.34),2);
  assert.equal(play(1,0,'master'),2);assert.equal(play(0,.4),2);
  const c=createMatch({kind:'chomp',rows:1,cols:2},{first:'bot',slipRate:1});
  assert.deepEqual(c.bot().state,[1]);
  assert.equal(c.play('0,0').winner,'bot');
});
test('a lucky win still has a missed opportunity, replay never rerolls',()=>{
  const g=createMatch({kind:'count',target:7},{slipRate:1});
  g.play('1');assert.throws(()=>g.review());assert.throws(()=>g.hint(1));
  g.bot(()=>0);g.play('1');g.bot(()=>0);g.play('1');g.bot();
  const {firstMissed,winner,turns}=g.review();
  assert.equal(winner,'student');assert.equal(firstMissed,1);
  assert.equal(turns[1].status,'missed');
  assert.equal(g.hint(1,1).move,undefined);assert.equal(g.hint(1,3).move,'2');
  assert.throws(()=>g.hint(2,1));
  const record=g.record(),fork=g.retry(1);
  fork.play('2');assert.equal(fork.view().state,2);assert.equal(g.view().winner,'student');
  assert.deepEqual(replayMatch(JSON.parse(JSON.stringify(record))).review(),g.review());
  assert.throws(()=>replayMatch({...record,moves:[...record.moves,'1']}));
});
test('a student with no winning move is never labelled as having missed one',()=>{
  const g=createMatch({kind:'count',target:29},{level:'master'});
  while(!g.view().winner)g.view().turn==='student'?g.play('1'):g.bot();
  assert.equal(g.review().firstMissed,null);
  assert.equal(g.hint(1),null);
  assert.ok(g.review().turns.every(t=>t.player==='bot'||t.status==='no-forced-win'));
});
test('Chomp square and two-row strategies leave no winning response',()=>{
  for(let n=2;n<=7;n++){
    const r=rulesFor({kind:'chomp',rows:n,cols:n});
    assert.equal(r.winning([n,n-1]),false);
    const g=createMatch(r.spec,{first:'bot',level:'master'});
    assert.deepEqual(g.bot().state,[n,...Array(n-1).fill(1)]);
    assert.equal(g.play('0,0').winner,'bot');
  }
});
test('Nim XOR agrees with independent exhaustive search, any best move is valid',()=>{
  const lookup=new Map();
  function solve(s){
    const k=s.join(',');
    if(!lookup.has(k))lookup.set(k,s.some((n,i)=>{
      for(let v=0;v<n;v++)if(!solve(s.map((x,j)=>i===j?v:x)))return true;
      return false;
    }));
    return lookup.get(k);
  }
  for(let i=0;i<=5;i++)for(let j=0;j<=5;j++)for(let k=0;k<=5;k++){
    if(!i&&!j&&!k)continue;
    const heaps=[i,j,k],spec={kind:'nim',heaps};
    assert.equal(rulesFor(spec).winning(heaps),solve(heaps));
    if(solve(heaps)){
      const result=createMatch(spec,{first:'bot',level:'master'}).bot(()=>.9);
      assert.equal(solve(result.state),false);
    }
  }
  const g=createMatch({kind:'nim',heaps:[1,1,1]});
  g.play('2,1');g.bot();g.play(g.view().legal[0]);
  assert.equal(g.review().firstMissed,null);
});
test('invalid ids, oversized boards, wrong turns and attempts to mutate a view',()=>{
  for(const spec of [{kind:'count',max:0},{kind:'nim',heaps:[0]},{kind:'chomp',cols:8},{kind:'count',target:5,bonus:1}]){
    assert.throws(()=>createMatch(spec));
  }
  const g=createMatch({kind:'nim',heaps:[2]});g.view().state[0]=7;
  assert.throws(()=>g.bot());assert.throws(()=>g.play('0,3'));assert.equal(g.play('0,2').winner,'student');
  assert.throws(()=>g.play('0,1'));assert.throws(()=>g.hint(1,4));
});
