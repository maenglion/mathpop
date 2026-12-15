import test from "node:test";
import assert from "node:assert/strict";
import {catalanNumber,countPaths,analyzePath,nextMoves,enumeratePaths} from "../src/catalan-path/index.js";
test("카탈란 수 및 대각선 경로의 정확한 경우의 수",()=>{
  [1,1,2,5,14,42,132,429,1430,4862,16796].forEach((v,n)=>{
    assert.equal(catalanNumber(n),BigInt(v));
    assert.equal(countPaths({n}),BigInt(v));
    assert.equal(countPaths({n,side:"row>=col"}),BigInt(v));
  });
  assert.equal(catalanNumber(20),6564120420n);
});
test("경로 완성, 미완성, 대각선 침범, 격자 밖",()=>{
  assert.ok(analyzePath({n:3},"RRDRDD").complete);
  assert.equal(analyzePath({n:3},"R").remainingCount,5n);
  assert.equal(analyzePath({n:3},"D").valid,false);
  assert.equal(analyzePath({n:2},"RRR").valid,false);
  assert.equal(analyzePath({n:2},"RX").errorIndex,1);
  assert.ok(analyzePath({n:2,side:"row>=col"},"DDRR").complete);
});
test("장애물, 다음 이동과 해답 열거",()=>{
  const options={n:2,blocked:[[1,1]]};
  assert.equal(countPaths(options),1n);
  assert.deepEqual(enumeratePaths(options).paths,["RRDD"]);
  assert.equal(analyzePath(options,"RD").valid,false);
  assert.deepEqual(nextMoves({n:2},"").map(x=>x.move),["R"]);
  const e=enumeratePaths({n:4},{limit:3});
  assert.equal(e.total,14n);
  assert.equal(e.paths.length,3);
  assert.ok(e.truncated);
  assert.ok(e.paths.every(p=>analyzePath({n:4},p).complete));
  assert.equal(countPaths({n:2,blocked:[[2,2]]}),0n);
});
