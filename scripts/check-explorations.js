// Regenerate the teacher-facing examples without any network calls.
import * as x from '../src/explorations/index.js';
import {gradeAnswer} from '../src/problem-review/index.js';

const out=console.log;
function table(header,rows) {
  const line=cells=>out('| '+cells.join(' | ')+' |');
  out('');line(header);line(header.map(()=>'---'));rows.forEach(line);out('');
}
const seq=n=>Array.from({length:n},(_,i)=>i+1);
const dotText=dots=>dots.map(([r,c])=>'('+[r+1,c+1].join(',')+')').join(' ');
const gridCounts=seq(5).map(target=>{
  const size=Math.max(4,target);
  const {common,productOnly,sumOnly}=x.compareDotRules({size,target});
  return [target,common.length+productOnly.length,common.length+sumOnly.length,common.length];
});
out('# MathPop 교사용 검산표');
out('');
out('학생 화면에 답을 공개하기 전에 교사가 확인하는 자료입니다. 행과 열은 1부터 표시합니다.');
out('');
out('## 1. 모눈칸');
table(['목표 수','곱셈','덧셈','공통 그림'],gridCounts);
const fifth=x.compareDotRules({size:5,target:5});
table(['5가 되는 그림의 점 (행, 열)','해당하는 규칙'],
  [...fifth.common.map(p=>[dotText(p),'두 규칙 모두']),...fifth.sumOnly.map(p=>[dotText(p),'덧셈만'])]);
out('## 2. 지오보드');
table(['4×4 못판에서 같은 답을 묶는 기준','종류 수','실제 배치 수'],x.equivalences.map((equivalence,i)=>{
  const groups=x.trapezoids({size:4,equivalence});
  return [['제자리','평행이동','이동·회전','이동·회전·뒤집기'][i],groups.length,
    groups.reduce((s,g)=>s+g.multiplicity,0)];
}));
out('## 3. 전개도와 주사위');
out('');
const c=x.netCatalog();
out('뚜껑 없는 상자가 되는 조각은 '+c.open.join(', ')+'의 '+c.open.length+'종입니다. 헥소미노 '+
  c.hexominoes.length+'종에서 '+c.nets.length+'종이 정육면체로 접힙니다.');
const d=x.rollPaths(), allowed=x.rollPaths({catalan:true}).paths.map(p=>p.path);
table(['경로','위','앞','오른쪽','카탈란 조건'],d.paths.map(p=>[
  p.path.replaceAll('R','→').replaceAll('U','↑'),p.top,p.front,p.right,allowed.includes(p.path)?'가능':'불가']));
out('윗면은 '+d.tops.length+'종, 전체 방향은 '+d.orientations+'종입니다.');
out('');
const shadows=x.reconstruct({top:[[1,1],[1,1]],front:[2,2],right:[2,2]});
table(['높이 배열의 앞줄','뒷줄','총 쌓기나무 수'],shadows.sort((a,b)=>a.count-b.count)
  .map(p=>[p.heights[0].join(', '),p.heights[1].join(', '),p.count]));
out('## 4. 양팔저울');
out('');
out('한 개가 가벼운 경우의 최소 보장 횟수입니다.');
table(['동전','한쪽에 올리는 첫 개수','최대 저울질 횟수'],[9,27].map(n=>{
  const t=x.lighterCoin(n);return [n,t.left.length,t.worst];
}));
const scale=x.twelveCoins();
out('12개 중 하나가 더 무겁거나 가벼운 경우, 아래 세 번의 배치를 그대로 사용합니다.');
table(['차례','왼쪽 번호','오른쪽 번호'],scale.weighings.map((w,i)=>[i+1,w.left.join(', '),w.right.join(', ')]));
const labels={leftHeavy:'왼쪽',rightHeavy:'오른쪽',balance:'수평'};
table(['다른 동전','무게','1회 무거운 쪽','2회 무거운 쪽','3회 무거운 쪽'],scale.candidates.map(v=>
  [v.coin,v.kind==='heavy'?'무거움':'가벼움',...v.outcomes.map(r=>labels[r])]));
out('## 5. 교사용 판정 예시');
out('');
out('규칙이나 참조 그림이 빠진 경우에는 학생의 오답 수에 포함하지 않습니다.');
table(['문항','학생 답','검산 결과 후보','판정'],[
  ['모눈칸 규칙 미정','grid-dots',{size:5,target:5},10],
  ['모눈칸 곱셈 확정','grid-dots',{size:5,target:5,rule:'product'},10],
  ['모눈칸 덧셈 확정','grid-dots',{size:5,target:5,rule:'sum'},10],
  ['못판의 중복 기준 미정','geoboard-trapezoids',{size:4},22],
  ['주사위에서 세는 단위 미정','die-paths',{n:2,catalan:false},5],
  ['원 위 점의 배열 미정','circle-regions',{n:6},31]
].map(([name,kind,given,answer])=>{
  const v=gradeAnswer({kind,given},answer);
  return [name,answer,v.review.interpretations.map(g=>g.answers[0]).join(' 또는 '),
    {hold:'보류',correct:'정답',incorrect:'오답'}[v.verdict]];
}));
