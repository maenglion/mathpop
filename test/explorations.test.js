import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as lab from '../src/explorations/index.js';
import {masterCells} from '../src/pentomino/shapes.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,[a,b].join(' vs '));

test('열린 상자 8종과 전개도 11종, 모서리와 꼭짓점 연결',()=>{
  const {open,hexominoes,nets}=lab.netCatalog();
  assert.deepEqual(open,['F','L','N','T','W','X','Y','Z']);
  assert.equal(hexominoes.length,35);
  assert.equal(nets.length,11);
  for (const {cells,parents} of nets) {
    assert.ok(parents.some(id=>open.includes(id)));
    const folded=lab.foldNet(cells);
    assert.equal(folded.edges.length,12);
    assert.equal(folded.vertices.length,8);
    assert.ok(folded.edges.every(e=>e.length===2));
    assert.ok(folded.vertices.every(v=>v.length===3));
    folded.faces.forEach((f,i)=>{
      assert.equal(folded.faces[f.opposite].opposite,i);
      assert.equal(new Set([i,f.opposite,...Object.values(f.arrows)]).size,6);
    });
  }
  assert.equal(lab.foldNet(masterCells('I')).valid,false);
  assert.equal(lab.foldNet(masterCells('P')).valid,false);
  assert.equal(lab.foldNet([[0,0],[0,1],[1,0],[6,4],[6,5]]).valid,false);
});

test('날개 끝 네 곳에 붙인 1번 면의 화살표가 가리키는 면',()=>{
  const cross=[[2,2],[1,2],[2,3],[3,2],[2,1]];
  const labels=[6,2,3,5,4,1];
  const targets=[[0,2],[2,4],[4,2],[2,0]].map(p=>{
    const {faces}=lab.foldNet([...cross,p]);
    return labels[faces[5].arrows.up];
  });
  assert.deepEqual(targets,[5,2,5,2]);
});

test('주사위 24방향에서 거울상 제외, 역회전 복원',()=>{
  const all=lab.dieOrientations();
  assert.equal(all.length,24);
  assert.equal(all.some(d=>String(d)==='1,6,5,2,4,3'),false);
  for(const d of all) {
    assert.deepEqual(lab.roll(lab.roll(d,'U'),'D'),d);
    assert.deepEqual(lab.roll(lab.roll(d,'R'),'L'),d);
  }
});

test('경로 6개, 전체 방향 5종, 윗면 4종, 카탈란 경로 2개',()=>{
  const {paths,tops,orientations}=lab.rollPaths();
  assert.deepEqual(paths.map(({path,top,front,right})=>[path,top,front,right]),[
    ['RRUU',1,2,4],['RURU',3,1,5],['RUUR',6,2,3],
    ['URRU',6,5,4],['URUR',2,3,6],['UURR',1,2,4]]);
  assert.equal(orientations,5);
  assert.deepEqual(tops,[1,2,3,6]);
  assert.deepEqual(lab.rollPaths({catalan:true}).paths.map(p=>p.path),['RRUU','RURU']);
  assert.equal(lab.rollPaths({n:6,catalan:true}).paths.length,132);
});

test('세 그림자만으로 복원되는 배치와 불가능한 투영',()=>{
  const v=lab.reconstruct({top:[[1,1],[1,1]],front:[2,2],right:[2,2]});
  assert.deepEqual(v.map(x=>x.count).sort(),[6,6,7,7,7,7,8]);
  assert.deepEqual(lab.reconstruct({top:[[1,0]],front:[1,2],right:[2]}),[]);
});

test('직육면체 표면 최단거리, 세 경우가 동률인 정육면체',()=>{
  const box=lab.surfaceRoutes(2,3,4);
  assert.deepEqual(box.routes.map(v=>v.lengthSquared),[41,45,53]);
  assert.equal(box.shortest[0].lengthSquared,41);
  assert.equal(lab.surfaceRoutes(1,1,1).shortest.length,3);
});

test('이집트식 두 배 표와 서로 다른 단위분수 두 개',()=>{
  const selected=lab.doublingTable(12,13).filter(r=>r.selected);
  assert.deepEqual(selected.map(r=>r.bundles),[1,4,8]);
  assert.equal(selected.reduce((n,r)=>n+r.items,0),156);
  assert.deepEqual(lab.twoUnitFractions(7,12),[[2,12],[3,4]]);
  for(let q=2;q<30;q++)for(let p=1;p<q;p++)
    for(const [a,b] of lab.twoUnitFractions(p,q)) {
      assert.ok(a<b);
      assert.equal(p*a*b,(a+b)*q);
    }
});

test('네 수 표기와 만든 기호의 왕복 변환',()=>{
  assert.deepEqual(lab.ancientNumber(234,'egypt'),[{unit:100,count:2},{unit:10,count:3},{unit:1,count:4}]);
  assert.deepEqual(lab.ancientNumber(61,'babylon'),[1,1]);
  assert.deepEqual(lab.ancientNumber(19,'maya'),[{bars:3,dots:4,zero:false}]);
  assert.equal(lab.ancientNumber(20,'maya')[1].zero,true);
  assert.deepEqual([4,6,9,11].map(n=>lab.ancientNumber(n,'roman')),['IV','VI','IX','XI']);
  const alphabet=['눈','해','달'];
  assert.deepEqual(lab.encodeNumber(5,alphabet),['해','달']);
  for(let n=0;n<200;n++)assert.equal(lab.decodeNumber(lab.encodeNumber(n,alphabet),alphabet),n);
  assert.throws(()=>lab.encodeNumber(4,['a','a']));
});

test('포락선의 접점은 선분 위에 있고 중점의 좌표 합은 일정',()=>{
  const lines=lab.stringArt({divisions:50});
  assert.equal(lines.length,49);
  for(const {midpoint:[a,b],from:[,y],to:[x],contact:[u,v]} of lines) {
    close(a+b,5);
    close(u/x+v/y,1);
    close(Math.sqrt(u)+Math.sqrt(v),Math.sqrt(10));
  }
  const third=lab.stringArt()[2];
  assert.deepEqual(third.midpoint,[1.5,3.5]);
  assert.deepEqual(third.contact,[0.9,4.9]);
  assert.ok(lab.stringArt({rule:'same'}).every(s=>s.contact===null&&s.midpoint[0]===s.midpoint[1]));
});

test('원 나누기의 교점과 영역을 실제 선분 교차 계산으로 검산',()=>{
  const cross=([x,y],[u,v])=>x*v-y*u,minus=([a,b],[c,d])=>[a-c,b-d];
  for(const layout of ['regular','general']) for(let n=1;n<=6;n++) {
    const points=Array.from({length:n},(_,i)=>{
      const a=i*2*Math.PI/n+Number(!i&&layout==='general')*.49;
      return [Math.cos(a),Math.sin(a)];
    });
    const segments=[],all=new Set();
    let pieces=1;
    for(let i=0;i<n;i++)for(let j=0;j<i;j++) {
      const a=points[i],u=minus(points[j],a),onLine=new Set();
      for (const [b,v] of segments) {
        const w=minus(b,a),den=cross(u,v);
        if(Math.abs(den)<1e-8)continue;
        const s=cross(w,v)/den,t=cross(w,u)/den;
        if(Math.min(s,t,1-s,1-t)<1e-8)continue;
        const id=String(u.map((d,h)=>Math.round((a[h]+s*d)*1e6)));
        onLine.add(id);all.add(id);
      }
      pieces+=1+onLine.size;
      segments.push([a,u]);
    }
    assert.deepEqual(lab.circleRegions(n,layout),{chords:segments.length,interiorPoints:all.size,regions:pieces});
  }
});

test('접힌 선의 구멍은 중복 없이 복원, 반사 벽과 모서리 처리',()=>{
  assert.deepEqual([[1,1],[2,1],[2,2]].map(([x,y])=>lab.unfoldPunch(4,4,x,y).length),[4,2,1]);
  const conf={width:6,height:4,from:[1,1],to:[5,1]};
  assert.deepEqual(lab.reflectPath({...conf,walls:['top']}),[[1,1],[3,4],[5,1]]);
  assert.deepEqual(lab.reflectPath({...conf,walls:['top','right']}),[[1,1],[4,4],[6,2],[5,1]]);
  assert.equal(lab.reflectPath({...conf,walls:['right','right']}),null);
  assert.equal(lab.reflectPath({...conf,width:4,to:[3,3],walls:['top','right']}),null);
});

test('도미노는 색 수가 같아도 배치 불가능할 수 있음',()=>{
  const board={rows:4,cols:4};
  assert.equal(lab.tileDominoes({...board,removed:[[0,0],[3,3]]}).reason,'color-count');
  const {dominoes}=lab.tileDominoes({...board,removed:[[0,0],[0,3]]});
  assert.equal(dominoes.length,7);
  assert.equal(new Set(dominoes.flat().map(p=>p.join(','))).size,14);
  for(const [[a,b],[c,d]] of dominoes)assert.equal(Math.abs(a-c)+Math.abs(b-d),1);
  assert.equal(lab.tileDominoes({rows:1,cols:4,removed:[[0,1],[0,2]]}).reason,'no-matching');
});

test('띠 자르기와 코흐 눈송이',()=>{
  assert.deepEqual(lab.stripLoops({halfTurns:0}),[[0],[1]]);
  assert.deepEqual(lab.stripLoops({halfTurns:1}),[[0,1]]);
  assert.deepEqual(lab.stripLoops({halfTurns:1,lanes:3}),[[0,2],[1]]);
  for (const [i,a] of [1,4/3,40/27].entries()) {
    close(lab.kochStage(i).areaRatio,a);
    close(lab.kochStage(i).perimeter,3*(4/3)**i);
    assert.equal(lab.kochStage(i).sides,3*4**i);
  }
});

test('스위치, 최소 보장 수, 순환 암호',()=>{
  assert.deepEqual(lab.switchLights(100),Array.from({length:10},(_,i)=>(i+1)**2));
  assert.equal(lab.guarantee(4,2),5);
  assert.equal(lab.guarantee(4,3),9);
  assert.equal(lab.shiftCipher('CAT',3),'FDW');
  assert.equal(lab.shiftCipher('C',-3),'Z');
});

test('가벼운 동전의 모든 위치를 재현해 최소 저울질 횟수 검증',()=>{
  for (const n of [1,2,3,4,8,9,10,27,81]) {
    const tree=lab.lighterCoin(n);
    assert.ok(3**tree.worst>=n && 3**(tree.worst-1)<n);
    for(let coin=1;coin<=n;coin++) {
      let cur=tree;
      while (!cur.coin) {
        assert.equal(cur.left.length,cur.right.length);
        cur=cur.cases[cur.left.includes(coin)?'leftLight':cur.right.includes(coin)?'rightLight':'balance'];
      }
      assert.equal(cur.coin,coin);
    }
  }
});

test('무거움·가벼움 미지의 12개 동전, 3회 실측 모의 결과 24종',()=>{
  const {weighings,candidates}=lab.twelveCoins();
  assert.equal(weighings.length,3);
  const observed=new Set();
  for(const {coin,kind,outcomes} of candidates) {
    const weigh=ids=>ids.reduce((s,id)=>s+(id===coin?(kind==='heavy'?11:9):10),0);
    const real=weighings.map(({left,right})=>{
      assert.equal(left.length,right.length);
      assert.equal(new Set([...left,...right]).size,left.length+right.length);
      return ['rightHeavy','balance','leftHeavy'][1+Math.sign(weigh(left)-weigh(right))];
    });
    assert.deepEqual(outcomes,real);observed.add(real.join(','));
  }
  assert.equal(observed.size,24);
  assert.ok(3**2<observed.size);
});
