import test from "node:test";
import assert from "node:assert/strict";
import {enumerateSquareSets, groupSquares} from "../src/tangram/squares.js";

const squares = enumerateSquareSets();
const byType = {min:2,max:5,unit:"types",distinguishSize:true};
const six = ["aabc","aabd","aabe","aac","aacde","aabbcde"];

test("칠교판 전체에서 정사각형이 되는 조각 묶음 아홉 가지", () => {
  assert.deepEqual(squares.map(s=>s.ids).sort(), [...six,"aa","bb","d"].sort());
  assert.deepEqual(groupSquares(squares,byType).flat().sort(), [...six].sort());
  assert.equal(groupSquares(squares,{...byType,unit:"pieces"}).length,7);
  assert.deepEqual(groupSquares(squares,{...byType,unit:"pieces",min:6,max:6}),[]);
});

// Independent of the search's triangle masks: check convex polygon separating
// axes, all pairwise distances (in units of the small leg), area and bounds.
function disjoint(a,b) {
  return [a,b].some(p => p.some(([x,y],i) => {
    const [u,v] = p[(i+1)%p.length];
    const project = ([r,s]) => (u-x)*s-(v-y)*r;
    const A=a.map(project), B=b.map(project);
    return Math.max(...A)<=Math.min(...B) || Math.max(...B)<=Math.min(...A);
  }));
}

test("모든 배치의 조각별 크기·합동, 영역, 겹침, 전체 넓이를 독립 검산", () => {
  const distances = {
    a:[1,1,2], b:[4,4,8], c:[2,2,4], d:[1,1,1,1,2,2], e:[1,1,1,2,2,5]
  };
  for (const {ids,side,area,placements} of squares) {
    assert.equal(placements.map(p=>p.id).sort().join(""),ids);
    let covered=0;
    for (const [i,{id,vertices:v}] of placements.entries()) {
      assert.ok(v.flat().every(n=>0<=n && n<=side));
      const d = v.flatMap(([x,y],j)=>v.slice(j+1).map(([u,w]) =>
        ((x-u)**2+(y-w)**2)*area/(2*side**2)));
      assert.deepEqual(d.sort((a,b)=>a-b),distances[id]);
      covered+=Math.abs(v.reduce((total,[x,y],j)=>{
        const [u,w]=v[(j+1)%v.length];
        return total+x*w-y*u;
      },0))/2;
      for (const other of placements.slice(i+1)) assert.ok(disjoint(v,other.vertices));
    }
    assert.equal(covered,side**2);
  }
});
