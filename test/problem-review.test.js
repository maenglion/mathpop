import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {reviewProblem,gradeAnswer,extractTangramProblem} from "../src/problem-review/index.js";

const square = given => ({kind:"tangram-square",given:{min:2,max:5,...given}});
const types = square({unit:"types",distinguishSize:true});
const submission = {count:6,combinations:["abca","aabd","aabe","aac","aacde","aabbcde"]};
const has = (report,code) => report.issues.some(x=>x.code===code);
const draft = "칠교판 조각 2개부터 5개까지 써서 만든 정사각형은 몇 가지일까요? (배치가 달라도 같은 조각을 쓰면 같은 것으로 셉니다.)";

test("답 6과 해답지만으로는 두 가지 해석을 구분할 수 없다",()=>{
  const problem=square({});
  const numeric=gradeAnswer(problem,6,{answerKey:6});
  assert.equal(numeric.verdict,"hold");
  assert.equal(numeric.matching.length,2);
  assert.equal(numeric.review.key.status,"partial");
  assert.ok(has(numeric.review,"different-answers"));
  assert.ok(has(numeric.review,"same-count-different-groups"));
  assert.deepEqual(reviewProblem(problem).interpretations,numeric.review.interpretations);
  const withSets=gradeAnswer(problem,submission);
  assert.equal(withSets.verdict,"hold");
  assert.equal(withSets.matching.length,1);
  assert.deepEqual(withSets.review.interpretations[withSets.matching[0]].assumptions,
    {unit:"types",distinguishSize:true});
});

test("종류 기준 여섯 조합과 조각 수 기준 일곱 조합, 중복 및 누락",()=>{
  assert.equal(gradeAnswer(types,submission).verdict,"correct");
  const physical=square({unit:"pieces",distinguishSize:true});
  const different=gradeAnswer(physical,submission);
  assert.equal(different.verdict,"incorrect");
  assert.deepEqual(different.comparisons[0],{missing:[["aa"],["bb"]],duplicate:[],unexpected:["aabbcde"]});
  assert.equal(gradeAnswer(physical,"7").verdict,"correct");
  const merged=square({unit:"pieces",distinguishSize:false});
  for (const pair of ["aa","bb"]) {
    const combinations=[...submission.combinations.slice(0,5),pair];
    assert.equal(gradeAnswer(merged,{count:6,combinations}).verdict,"correct");
  }
  const repeated=gradeAnswer(merged,{count:6,combinations:["aa","bb",...submission.combinations.slice(0,4)]});
  assert.equal(repeated.verdict,"incorrect");
  assert.deepEqual(repeated.comparisons[0].duplicate,["bb"]);
});

test("괄호의 단서까지 추출하되 자유 문장 초안은 채점 보류",()=>{
  const problem=extractTangramProblem(draft);
  assert.deepEqual(problem.given,{min:2,max:5,unit:"pieces"});
  const check=gradeAnswer(problem,6);
  assert.deepEqual(check.review.interpretations.map(i=>i.answers[0]),[7,6]);
  assert.equal(check.verdict,"hold");
  const clear=extractTangramProblem(draft+" 모양이 같아도 넓이가 다르면 서로 다른 종류입니다.");
  assert.equal(clear.given.distinguishSize,true);
  assert.equal(gradeAnswer(clear,6).verdict,"hold");
  assert.equal(reviewProblem(extractTangramProblem(draft+" 크기가 다르면 다른 종류. 크기가 달라도 한 종류.")).status,"invalid");
  const typed=extractTangramProblem(draft.replace("2개부터 5개까지","2~5종류")+" 크기가 달라도 모양이 같으면 한 종류입니다.");
  assert.equal(typed.given.unit,"types");
  assert.equal(typed.given.distinguishSize,false);
});

test("불명확한 입력과 해답 불일치는 학생 오답으로 확정하지 않는다",()=>{
  for(const problem of [
    {...types,unresolved:["그림의 크기를 읽지 못함"]}, {...types,conflicts:["조건 충돌"]},
    square({max:1}),square({unit:"pieces",size:true}), square({unit:"items"}),
    {kind:"tangram-square",given:{}},{kind:"other",given:{}},null
  ]) assert.equal(gradeAnswer(problem,42).verdict,"hold");
  for (const unknown of [null,"","6일까?",false,6.1,{count:6,combinations:["?"]}])
    assert.equal(gradeAnswer(types,unknown).verdict,"hold");
  assert.equal(gradeAnswer(types,7,{answerKey:7}).verdict,"hold");
  assert.equal(gradeAnswer(types,6,{answerKey:6}).verdict,"correct");
  assert.equal(gradeAnswer({...types,mode:"open"},7).verdict,"hold");
});

test("학습 범위 누락과 미확인을 분리하고 가르친 개념으로 재검토",()=>{
  assert.equal(reviewProblem(types).scope.status,"unchecked");
  const result=gradeAnswer(types,7,{learned:["조각 세기"]});
  assert.equal(result.verdict,"hold");
  assert.deepEqual(result.review.scope.missing,["모양과 크기 비교"]);
  assert.equal(gradeAnswer(types,7,{learned:["조각 세기","모양과 크기 비교"]}).verdict,"incorrect");
});

test("카탈란 경로는 미지정 방향을 임의로 고르지 않으며 0가지와 큰 수도 정확히 비교",()=>{
  const problem={kind:"catalan-path",given:{n:2,blocked:[[0,1]]}};
  const review=reviewProblem(problem);
  assert.equal(review.canGrade,false);
  assert.deepEqual(review.interpretations.map(i=>i.answers[0]),["0","2"]);
  problem.given.side="row<=col";
  assert.equal(gradeAnswer(problem,0).verdict,"correct");
  problem.given={n:40,side:"row<=col"};
  assert.equal(gradeAnswer(problem,"2622127042276492108820").verdict,"correct");
  assert.doesNotThrow(()=>JSON.stringify(reviewProblem(problem)));
});

test("나머지 문제의 복수해, 전체 해 목록, 모순을 구분한다",()=>{
  const conditions=[{divisor:6,remainder:4},{divisor:8,remainder:6},{divisor:12,remainder:10}];
  const problem={kind:"remainders",given:{min:100,max:150,conditions}};
  const ambiguous=gradeAnswer(problem,118);
  assert.equal(ambiguous.verdict,"hold");
  assert.deepEqual(ambiguous.review.issues.find(e=>e.code==="non-unique").examples,[118,142]);
  assert.equal(gradeAnswer({...problem,mode:"all"},[142,"118"]).verdict,"correct");
  assert.equal(gradeAnswer({...problem,mode:"all"},[118]).verdict,"incorrect");
  conditions.push({divisor:6,remainder:5});
  assert.equal(reviewProblem(problem).status,"invalid");
  assert.equal(gradeAnswer(problem,118).verdict,"hold");
});

test("에이전트가 JSON 표준 입력으로 문항을 먼저 검토",()=>{
  const out=execFileSync(process.execPath,["scripts/review-problem.js"],{
    input:JSON.stringify({problem:types,studentAnswer:submission}),encoding:"utf8"
  });
  assert.equal(JSON.parse(out).verdict,"correct");
});
