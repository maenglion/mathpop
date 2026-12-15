import test from "node:test";
import assert from "node:assert/strict";
import {createBoard,addCube,removeCube,countCubes,project,pickCube,removeFromRay,removeFromView,matchesHeights,matchesViews} from "../src/stacking-cubes/index.js";
test("배치 및 지지조건, 이전 상태 불변",()=>{
  const a=createBoard({width:3,depth:2,maxHeight:2});
  const b=addCube(a,{x:1,y:0}).board;
  const c=addCube(b,{x:1,y:0,z:1}).board;
  assert.equal(countCubes(a),0);
  assert.equal(countCubes(b),1);
  assert.equal(countCubes(c),2);
  assert.equal(addCube(c,{x:1,y:0}).reason,"height-limit");
  assert.equal(addCube(c,{x:0,y:0,z:2}).reason,"unsupported-or-occupied");
});
test("5면에서 본 모양 및 보이는 큐브",()=>{
  const b=createBoard({width:3,depth:2,heights:[[1,2,0],[0,1,3]]});
  assert.deepEqual(project(b,"top").mask,[[1,1,0],[0,1,1]]);
  assert.deepEqual(project(b,"front").mask,[[0,0,1],[0,1,1],[1,1,1]]);
  assert.deepEqual(project(b,"back").mask,[[1,0,0],[1,1,0],[1,1,1]]);
  assert.deepEqual(project(b,"right").mask,[[0,1],[1,1],[1,1]]);
  assert.deepEqual(project(b,"left").mask,[[1,0],[1,1],[1,1]]);
  assert.deepEqual(project(b,"front").visible[2][1],{x:1,y:0,z:0});
  assert.deepEqual(project(b,"back").visible[2][1],{x:1,y:1,z:0});
  assert.ok(matchesHeights(b,[[1,2,0],[0,1,3]]));
  assert.ok(matchesViews(b,{top:[[1,1,0],[0,1,1]],front:[[0,0,1],[0,1,1],[1,1,1]]}));
});
test("카메라 방향 변경에 따라 가장 앞 큐브 선택·제거",()=>{
  const b=createBoard({width:2,depth:2,heights:[[1,0],[1,0]]});
  assert.deepEqual(pickCube(b,[0.5,-2,0.5],[0,1,0]).cube,{x:0,y:0,z:0});
  assert.deepEqual(pickCube(b,[0.5,4,0.5],[0,-1,0]).cube,{x:0,y:1,z:0});
  const result=removeFromRay(b,[0.5,4,0.5],[0,-1,0]);
  assert.deepEqual(result.board.heights,[[1,0],[0,0]]);
  assert.equal(countCubes(b),2);
  assert.equal(pickCube(b,[5,5,5],[1,0,0]),null);
  assert.deepEqual(removeFromView(b,"front",0,0).board.heights,[[0,0],[1,0]]);
});
test("하단 조각 제거 및 위 조각의 낙하 또는 거부",()=>{
  const b=createBoard({width:1,depth:1,heights:[[3]]});
  const result=removeCube(b,{x:0,y:0,z:0});
  assert.equal(countCubes(result.board),2);
  assert.equal(result.moved.length,2);
  assert.equal(removeCube(b,{x:0,y:0,z:0},{policy:"reject"}).ok,false);
  assert.equal(removeCube(b,{x:0,y:0,z:2},{policy:"reject"}).ok,true);
});
