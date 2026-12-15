import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as p from '../src/paper/index.js';
const v=[[50,0],[50,100]],h=[[0,50],[50,50]],right=[90,50],bottom=[25,80];
const half=p.fold(p.newSheet(),v,right),quarter=p.fold(half,h,bottom);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
function contains(poly,[x,y]){
  const sides=poly.map(([u,w],i)=>{
    const [a,b]=poly[(i+1)%poly.length];
    return (a-u)*(y-w)-(b-w)*(x-u);
  });
  return sides.every(s=>s>=-1e-7)||sides.every(s=>s<=1e-7);
}
const layers=(s,xy)=>s.pieces.filter(o=>contains(o.poly,xy)).length;
test('fold preserves material and reflects only selected layers',()=>{
  near(p.sheetArea(quarter),10000);
  assert.equal(layers(quarter,[20,30]),4);
  assert.equal(layers(quarter,[70,70]),0);
  assert.equal(layers(p.fold(p.newSheet(),v,[0,10]),[70,70]),2);
  const diagonal=p.fold(p.newSheet(),[[0,0],[100,100]],[0,100]);
  assert.equal(layers(diagonal,[60,10]),2);
  near(p.sheetArea(p.unfold(diagonal)),10000);
});
test('four separate apertures, two on a crease, one over both creases',()=>{
  for(const [center,holes] of [
    [[25,25],[[25,25],[25,75],[75,25],[75,75]]],
    [[50,25],[[50,25],[50,75]]],
    [[50,50],[[50,50]]]
  ]){
    const flat=p.unfold(p.punch(quarter,p.stencil('diamond',center,7.5)));
    near(p.sheetArea(flat),10000-holes.length*112.5);
    for(let x=.37;x<100;x+=2)for(let y=.41;y<100;y+=2){
      const hole=holes.some(([u,w])=>Math.abs(x-u)+Math.abs(y-w)<7.5);
      assert.equal(layers(flat,[x,y])>0,!hole);
    }
  }
});
test('partial coverage on an asymmetric fold does not manufacture a second hole',()=>{
  const s=p.fold(p.newSheet(),[[70,0],[70,100]],right);
  const a=p.punch(s,p.stencil('square',[20,30],4));
  const b=p.punch(a,p.stencil('square',[55,30],4));
  near(p.sheetArea(b),10000-3*64);
  for(const x of [20,55,85])assert.equal(layers(p.unfold(b),[x,30]),0);
  assert.ok(layers(p.unfold(b),[40,30]));
});
test('straight cut through a two-fold corner, then open one fold and refold on same axis',()=>{
  const clipped=p.cut(quarter,[[10,0],[0,10]],[0,0]);
  near(p.sheetArea(clipped),9800);
  const once=p.unfold(clipped,1);
  assert.equal(once.creases.length,1);
  const flat=p.unfold(p.fold(once,h,bottom));
  near(p.sheetArea(flat),9800);
  for(const x of [1,99])for(const y of [1,99])assert.equal(layers(flat,[x,y]),0);
});
test('oblique folds and partial opening agree with an independent forward point map',()=>{
  const a=[[26,0],[68,100]],b=[[0,74],[100,47]];
  const folded=p.fold(p.fold(p.newSheet(),a,[100,1]),b,[25,97]);
  near(p.sheetArea(folded),10000);
  const s=p.unfold(p.punch(folded,p.stencil('square',[33,44],9)),1);
  const flat=p.unfold(p.cut(s,[[0,20],[30,0]],[0,0]));
  function mirror([x,y],[[u,v],[a,b]],sign){
    const i=a-u,j=b-v,c=i*(y-v)-j*(x-u);
    if(sign*c<0)return [x,y];
    const t=((x-u)*i+(y-v)*j)/(i*i+j*j);
    return [2*(u+t*i)-x,2*(v+t*j)-y];
  }
  for(let x=.31;x<100;x+=1.75)for(let y=.79;y<100;y+=1.75){
    const q=mirror([x,y],a,-1),[u,v]=mirror(q,b,1);
    const keep=(Math.abs(u-33)>9||Math.abs(v-44)>9)&&2*q[0]+3*q[1]>60;
    assert.equal(layers(flat,[x,y])>0,keep);
  }
});
test('history is immutable, replayable and suitable for animated opening',()=>{
  const initial=structuredClone(quarter);
  const fixture=JSON.parse(readFileSync(new URL('../examples/paper/two-folds.json',import.meta.url)));
  const s=p.replayPaper(fixture.steps);near(p.sheetArea(s),9550);
  assert.equal(s.creases.length,0);
  assert.deepEqual(p.openingFrame(quarter,1),p.unfold(quarter,1));
  near(p.sheetArea(p.openingFrame(quarter,.5)),5000);
  assert.deepEqual(quarter,initial);
  assert.equal(p.stencil('circle',[0,0],2).length,32);
  const triangle=p.stencil('triangle',[30,30],7);
  near(p.sheetArea(p.punch(half,triangle.reverse())),10000-2*p.area(triangle));
});
test('invalid folds, gap folds, empty results and non-convex stencils are rejected',()=>{
  const split=p.punch(p.newSheet(),[[40,-1],[60,-1],[60,110],[40,110]]);
  for(const fn of [()=>p.fold(split,v,right),()=>p.fold(half,v,right),()=>p.fold(half,h,[20,50]),
    ()=>p.cut(half,v,[20,20]),()=>p.cut(half,v,right),()=>p.fold(half,[right,right],bottom),
    ()=>p.punch(quarter,p.stencil('square',[80,80],3)),()=>p.punch(half,[[0,0],[10,1],[0,2],[2,1]]),
    ()=>p.punch(half,[[0,0],[10,1],[0,2],[0,0]]),()=>p.unfold(half,2),()=>p.unfold(half,-1),
    ()=>p.replayPaper(Array(101).fill({type:'open'})),()=>p.replayPaper([{type:'bad'}])])assert.throws(fn);
  let s=p.newSheet();
  for(let i=1;i<=10;i++)s=p.fold(s,[[100/2**i,0],[100/2**i,100]],right);
  assert.throws(()=>p.fold(s,h,bottom));
});
