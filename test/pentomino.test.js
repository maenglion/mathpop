import test from "node:test";
import assert from "node:assert/strict";
import {MASTER,PIECE_IDS,catalog,masterCells,orientations,shapeKey,PRESETS,
 gridToPlacements,solve,findPresets,createPuzzle,validatePlacement} from "../src/pentomino/index.js";

test("12개의 서로 다른 연결된 자유형, 단면형 18 및 고정형 63",()=>{
  assert.equal(Object.keys(MASTER).length,12);
  for(const id of PIECE_IDS){
    const cells=masterCells(id);
    const set=new Set(cells.map(c=>c.join(",")));
    assert.equal(set.size,5);
    const visited=new Set(),queue=[cells[0]];
    while(queue.length){
      const [r,c]=queue.pop(),k=[r,c].join(",");
      if(visited.has(k)||!set.has(k)) continue;
      visited.add(k);queue.push([r+1,c],[r-1,c],[r,c+1],[r,c-1]);
    }
    assert.equal(visited.size,5);
  }
  assert.equal(catalog("free").length,12);
  assert.equal(catalog("one-sided").length,18);
  assert.equal(catalog("fixed").length,63);
  const canonical=new Set(PIECE_IDS.map(id=>orientations(masterCells(id),"free").map(o=>shapeKey(o.cells)).sort()[0]));
  assert.equal(canonical.size,12);
});
for(const p of PRESETS) test("검증 프리셋 "+p.id,()=>{
  const a=validatePlacement({...p,mode:"one-sided"},gridToPlacements(p.solution));
  assert.ok(a.complete,JSON.stringify(a));
  assert.equal(a.targetCells,5*p.pieceIds.length);
});
test("격자 변경 시 선택 수량 5→12→3, 회전된 격자도 지원",()=>{
  for(const [width,height,n] of [[5,5,5],[10,6,12],[6,10,12],[3,5,3],[4,5,4],[5,6,6]]) {
    const q=createPuzzle({width,height,flipAllowed:false});
    assert.equal(q.status,"solved");
    assert.equal(q.pieceIds.length,n);
    assert.equal(q.filledCells,0);
    assert.equal(q.placedPieces,0);
    assert.ok(validatePlacement(q,q.answer.placements).complete);
  }
});
test("구멍 위치 명시 필수, 유효 면적 기준",()=>{
  assert.equal(solve({width:6,height:6}).status,"invalid-board");
  assert.equal(solve({width:8,height:8}).status,"invalid-board");
  assert.equal(solve({width:6,height:6,blocked:[[2,2]]}).pieceIds.length,7);
  assert.equal(solve({width:8,height:8,blocked:[[3,3],[3,4],[4,3],[4,4]]}).pieceIds.length,12);
});
test("실제 백트래킹으로 해를 찾고, 예시와 다른 유효 답도 허용",()=>{
  const options={width:5,height:5,mode:"one-sided",preferPresets:false,timeoutMs:5000};
  const q=solve(options);
  assert.equal(q.status,"solved");
  assert.equal(q.source,"solver");
  assert.ok(validatePlacement(q,q.placements).complete);
  const all=findPresets({width:5,height:5,mode:"one-sided"});
  assert.ok(all.length>1);
  const a=all[0], b=all.find(p=>p.pieceIds.every(id=>a.pieceIds.includes(id))&&p.solution.join()!==a.solution.join());
  assert.ok(b);
  assert.ok(validatePlacement(a,b.placements).complete);
});
test("해 없음과 제한 시간 구분",()=>{
  assert.equal(solve({width:1,height:5,pieceIds:["X"],preferPresets:false}).status,"no-solution");
  assert.equal(solve({width:5,height:5,maxNodes:0,preferPresets:false}).status,"timeout");
});
test("반전 OFF는 거울상 거부하고 ON은 허용, 고정형은 회전 금지",()=>{
  const free=orientations(masterCells("L"),"free");
  const mirrored=free.find(o=>o.reflected).cells;
  const p=[{id:"L",cells:mirrored}];
  assert.equal(validatePlacement({width:5,height:5,pieceIds:["L"],mode:"one-sided"},p).valid,false);
  assert.equal(validatePlacement({width:5,height:5,pieceIds:["L"],mode:"free"},p).valid,true);
  const rotated=orientations(masterCells("L"),"one-sided")[1].cells;
  assert.equal(validatePlacement({width:5,height:5,pieceIds:["L"],mode:"fixed"},[{id:"L",cells:rotated}]).valid,false);
});
test("겹침, 조각 중복, 막힌 칸, 범위 밖 및 잘못된 셀 거절",()=>{
  const q=solve({width:5,height:5});
  const p=q.placements[0];
  assert.equal(validatePlacement(q,[p,p]).valid,false);
  assert.equal(validatePlacement({...q,blocked:[p.cells[0]]},[p]).valid,false);
  assert.equal(validatePlacement(q,[{id:p.id,cells:p.cells.map(([r,c])=>[r+100,c])}]).valid,false);
  assert.equal(validatePlacement(q,[{id:p.id,cells:Array(5).fill(p.cells[0])}]).valid,false);
  const a={id:"I",cells:masterCells("I")}, b={id:"L",cells:masterCells("L")};
  assert.ok(validatePlacement({width:5,height:5,pieceIds:["I","L"]},[a,b]).errors.some(e=>e.startsWith("overlap")));
  assert.equal(validatePlacement(q,[]).complete,false);
});
