import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {gradeAnswer,reviewProblem} from '../src/problem-review/index.js';
import {
  board, dotPatterns, compareDotRules, scoreDots, describePegs, trapezoids, equivalences
} from '../src/explorations/index.js';

test('같은 4×4라도 모눈칸은 폭 4, 못판은 폭 3',()=>{
  assert.deepEqual(board('peg',4).spans,[3,3]);
  assert.deepEqual(board('cell',4).spans,[4,4]);
  assert.equal(board('cell',4).index([1,2]),6);
  assert.throws(()=>board('peg',4).index([4,0]));
  assert.throws(()=>scoreDots({size:5,rule:'sum',dots:[[0,1],[0,1]]}));
});

test('4×4 예시 전체를 독립적인 부분집합 전수 검사와 대조',()=>{
  for (const rule of ['product','sum']) {
    const brute=[[],[],[],[],[]];
    for (let mask=1;mask<65536;mask++) {
      let sum=0;
      for (let i=0;i<16&&sum<=4;i++) {
        if (!(mask&(1<<i))) continue;
        const r=1+(i>>2),c=1+i%4;
        sum+=Math.min(r,c)===1?Math.max(r,c):rule==='product'?r*c:r+c;
      }
      if (sum<=4) brute[sum].push(mask);
    }
    for (let target=1;target<=4;target++) {
      const values=dotPatterns({size:4,target,rule});
      const masks=values.map(ps=>ps.reduce((m,[r,c])=>m|(1<<(4*r+c)),0));
      assert.deepEqual(masks.sort((a,b)=>a-b),brute[target]);
      assert.equal(masks.length,[0,1,2,4,6][target]);
      assert.equal(compareDotRules({size:4,target}).common.length,masks.length);
    }
  }
});

test('5는 공통 10종과 덧셈 두 가지, 12까지 서로 다른 규칙',()=>{
  const {common,productOnly,sumOnly,witnesses}=compareDotRules({size:5,target:5});
  assert.equal(common.length,10);
  assert.deepEqual(productOnly,[]);
  assert.deepEqual(sumOnly,[[[1,2]],[[2,1]]]);
  assert.deepEqual(witnesses[0],{cell:[1,2],product:6,sum:5});
  assert.deepEqual(['product','sum'].map(rule=>dotPatterns({size:12,target:12,rule}).length),[184,364]);
});

test('정답지와 일부 가설이 일치해도 자동 확정하지 않음',()=>{
  const problem={kind:'grid-dots',given:{size:5,target:5}};
  for (const student of [10,12,9]) {
    const result=gradeAnswer(problem,student,{answerKey:12});
    assert.equal(result.verdict,'hold');
    assert.equal(result.review.key.status,'partial');
  }
  const clarified={...problem,given:{...problem.given,rule:'product'}};
  assert.equal(gradeAnswer(clarified,10).verdict,'correct');
  assert.equal(gradeAnswer(clarified,12).verdict,'incorrect');
  assert.equal(gradeAnswer(clarified,10,{answerKey:12}).verdict,'hold');
  assert.equal(gradeAnswer({...clarified,unresolved:['제3의 규칙을 사용함']},12).verdict,'hold');
  assert.equal(gradeAnswer({...problem,given:{size:4,target:4}},6).verdict,'hold');
});

test('모든 그림 제출 시 순서를 무시하되 누락과 중복을 따로 기록',()=>{
  const given={size:5,target:5,rule:'sum',requireDrawings:true};
  const problem={kind:'grid-dots',given};
  const drawings=dotPatterns(given).reverse().map(p=>p.reverse());
  assert.equal(gradeAnswer(problem,{drawings}).verdict,'correct');
  assert.equal(gradeAnswer(problem,12).verdict,'hold');
  assert.equal(gradeAnswer(problem,{count:99,drawings}).verdict,'hold');
  drawings[1]=drawings[0];
  drawings[3]=[[0,0]];
  const result=gradeAnswer(problem,{drawings});
  assert.equal(result.verdict,'incorrect');
  assert.deepEqual(result.comparisons[0].duplicate,[1]);
  assert.deepEqual(result.comparisons[0].unexpected,[3]);
  assert.equal(result.comparisons[0].missing.length,2);
  assert.equal(gradeAnswer(problem,{drawings:[[[0,0],[0,0]]]}).verdict,'hold');
  assert.equal(gradeAnswer(problem,{drawings:[[[5,1]]]}).verdict,'hold');
});

test('기울어진 정사각형의 넓이·내부 점과 퇴화한 도형',()=>{
  const s=describePegs({size:3,points:[[0,1],[2,1],[1,2],[1,0]]});
  assert.equal(s.area,2);
  assert.equal(s.square,true);
  assert.equal(s.interior,1);
  assert.equal(s.boundary,4);
  assert.equal(s.parallel.length,2);
  assert.equal(describePegs({size:4,points:[[0,0],[0,1],[0,2],[1,1]]}).valid,false);
  assert.equal(describePegs({size:4,points:[[0,0],[3,0],[0,3],[1,1]]}).valid,false);
});

test('4×4 못판은 332개 배치. 각 중복 기준에서 원래 배치 수가 보존됨',()=>{
  const results=equivalences.map(equivalence=>trapezoids({size:4,equivalence}));
  assert.deepEqual(results.map(v=>v.length),[332,148,37,22]);
  for (const group of results) {
    assert.equal(group.reduce((s,g)=>s+g.multiplicity,0),332);
    for (const {vertices} of group) {
      const d=describePegs({size:4,points:vertices});
      assert.equal(d.parallel.length,1);
    }
  }
  // Independent congruence test: compare all six distances over dihedral vertex orders.
  const keys=results[0].map(({vertices:v})=>{
    const orders=[];
    for(let i=0;i<4;i++) for(const dir of [-1,1]) {
      const p=v.map((_,j)=>v[(4+i+dir*j)%4]);
      const edges=[];
      for(let a=0;a<4;a++) for(let b=0;b<a;b++)
        edges.push((p[a][0]-p[b][0])**2+(p[a][1]-p[b][1])**2);
      orders.push(JSON.stringify(edges));
    }
    return orders.sort()[0];
  });
  assert.equal(new Set(keys).size,22);
});

test('그림 조건이 미확인인 경우, 범위 밖의 판, 미등록 조건은 보류',()=>{
  const problem={kind:'geoboard-trapezoids',given:{size:4,equivalence:'reflect'}};
  assert.equal(gradeAnswer(problem,22).verdict,'correct');
  assert.equal(gradeAnswer({...problem,unresolved:['참조 그림 누락']},22).verdict,'hold');
  for(const given of [{size:4},{size:4,noOtherPins:true},{size:7,equivalence:'rotate'}])
    assert.equal(gradeAnswer({...problem,given},22).verdict,'hold');
});

test('주사위와 원 나누기에서도 미확정 조건과 확정 조건을 구별',()=>{
  const die={kind:'die-paths',given:{n:2}};
  const report=reviewProblem(die);
  assert.deepEqual(report.interpretations.map(v=>v.answers[0]),[6,4,5,2,2,2]);
  assert.equal(report.canGrade,false);
  assert.equal(gradeAnswer({...die,given:{n:2,catalan:false,unit:'orientation'}},5).verdict,'correct');
  const circle={kind:'circle-regions',given:{n:6}};
  assert.deepEqual(reviewProblem(circle).interpretations.map(v=>v.answers[0]),[30,31]);
  assert.equal(gradeAnswer(circle,30).verdict,'hold');
  assert.equal(gradeAnswer({...circle,given:{n:6,layout:'regular'}},30).verdict,'correct');
});

test('교사용 JSON 세 예시를 실제 채점 명령으로 확인',()=>{
  for (const [file,expected] of [['dots-review','hold'],['pegs-review','hold'],['dots-drawings','correct']]) {
    const input=readFileSync(new URL('../examples/'+file+'.json',import.meta.url),'utf8');
    const run=spawnSync(process.execPath,['scripts/review-problem.js'],{
      cwd:new URL('../',import.meta.url),input,encoding:'utf8'});
    assert.equal(run.status,0,run.stderr);
    assert.equal(JSON.parse(run.stdout).verdict,expected);
  }
});
