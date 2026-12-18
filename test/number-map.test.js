import test from 'node:test';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {classify, decimalInfo, fractionInfo} from '../src/number-map/index.js';
import {terms,quiz} from '../examples/number-map/terms.js';
import {buildNumberMap} from '../scripts/build-number-map.js';

test('the written fraction and the number it represents are separate properties',()=>{
  const one=classify('5/5');
  assert.equal(one.fraction.kind,'가분수');
  assert.deepEqual(one.path,['실수','유리수','정수','양의 정수']);
  assert.equal(one.point,1);
  assert.equal(classify('9/5').fraction.kind,'가분수');
  assert.equal(classify('9/35').fraction.kind,'진분수');
  assert.equal(classify('1 4/5').point,classify('9/5').point);
  assert.equal(classify('6/8').fraction.lowest,false);
  assert.equal(classify('−3/2').polarity,'음수');
  assert.equal(classify('0/5').leaf,'0');
});
test('Korean school convention, signs, prime and composite, radicals',()=>{
  for(const n of ['0','-0','0.00','√0']) {
    assert.equal(classify(n).polarity,'0');
    assert.deepEqual(classify(n).traits,['짝수']);
  }
  assert.deepEqual(classify('1').traits,['홀수']);
  assert.deepEqual(classify('2').traits,['짝수','소수(素數)']);
  assert.deepEqual(classify('√9').traits,['홀수','소수(素數)']);
  assert.deepEqual(classify('√81').traits,['홀수','합성수']);
  assert.equal(classify('-sqrt(9)').leaf,'음의 정수');
  assert.equal(classify('−√2').leaf,'무리수');
  assert.equal(classify('π').leaf,'무리수');
  assert.equal(classify('3.14').a,157);
  assert.equal(classify('3.14').b,50);
});
test('no approximate comparison for decimals or repeated blocks',()=>{
  assert.equal(classify('0.(3)').b,3);
  assert.equal(classify('0.1(6)').b,6);
  assert.equal(classify('0.(9)').point,1);
  assert.equal(classify('0.333333').b,1000000);
  assert.equal(classify('0.00000001').b,100000000);
  assert.equal(decimalInfo(9,35).prefix,'2');
  assert.equal(decimalInfo(9,35).repeat,'571428');
  assert.equal(decimalInfo(3,97).truncated,true);
  assert.equal(decimalInfo(3,97).type,'순환소수');
});
test('every numerator / denominator setting preserves the count and the exact value',()=>{
  for(let a=1;a<=36;a++) for(let b=1;b<=36;b++){
    const f=fractionInfo(a,b),v=classify(a+'/'+b);
    assert.equal(f.whole*b+f.left,a);
    assert.equal(v.a*b,v.b*a);
    assert.equal(v.b===1,f.left===0);
    assert.equal(f.kind==='가분수',a>=b);
    assert.equal(v.decimal.type==='유한소수',1000000%v.b===0);
  }
});
test('bad input never becomes a value',()=>{
  for(const s of ['3/0','1/000','1e3','0/0','1 5/5','-','√-1','<img>','4 + 5','π/3','0.333…','0.123456789'])
    assert.throws(()=>classify(s));
});
test('all terms have an example and a focus grade in their timeline',()=>{
  assert.equal(new Set(terms.map(t=>t.name)).size,48);
  for(const t of terms){
    assert.match(t.focus,/^(초[1-6]|중[1-3])$/);
    const stages=(t.focus[0]==='초'?t.elementary:t.middle).split('|');
    assert.ok(stages.some(s=>s[0]===t.focus[1]),t.name);
    assert.ok(t.definition&&t.en&&t.example);
    assert.ok(Number.isFinite(classify(t.sample).point));
  }
  assert.equal(quiz.length,6);
  assert.ok(quiz.every(([,q,options,index,why])=>q && options[index] && why));
});
test('single-file build contains executable inline modules with no server dependency',async()=>{
  const html=await buildNumberMap();
  assert.doesNotMatch(html,/<link rel="stylesheet"|<script[^>]+src=|^import |^export |\bfetch\(/m);
  new Script(html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]);
});
