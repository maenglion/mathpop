import {integer} from './grid.js';
import {PIECE_IDS, masterCells, orientations, shapeKey} from '../pentomino/shapes.js';
import {enumeratePaths} from '../catalan-path/index.js';
import {createBoard, matchesViews, countCubes} from '../stacking-cubes/index.js';

// A signed axis is one of ±1, ±2, ±3. Each frame is [right, down, outward].
// Signs preserve handedness. Reflection of a sheet is not a rotation of a labelled die.
const moves = [
  [0,1, ([u,v,n])=>[-n,v,u]], [1,0, ([u,v,n])=>[u,-n,v]],
  [0,-1, ([u,v,n])=>[n,v,-u]], [-1,0, ([u,v,n])=>[u,n,-v]]
];
const key = cell => cell.join(',');
const sorted = a => [...a].sort((x,y)=>x-y);
const directions = ['right','down','left','up'];

export function foldNet(cells) {
  if (!Array.isArray(cells)||![5,6].includes(cells.length) ||
      !cells.every(c=>Array.isArray(c)&&c.length===2&&c.every(v=>Number.isInteger(v)&&Math.abs(v)<1000)))
    throw new TypeError('서로 다른 정사각형 5개 또는 6개가 필요합니다.');
  const locations = new Map(cells.map((p,i)=>[key(p),i]));
  if (locations.size!==cells.length) return {valid:false,reason:'duplicate-cell'};
  const frames = [[1,2,3]], queue = [0];
  for (const i of queue) {
    const [r,c]=cells[i];
    for (const [dr,dc,fold] of moves) {
      const j=locations.get(key([r+dr,c+dc]));
      if (j===undefined) continue;
      const next=fold(frames[i]);
      if (!frames[j]) {frames[j]=next;queue.push(j);}
      else if (key(frames[j])!==key(next)) return {valid:false,reason:'inconsistent-fold'};
    }
  }
  if (queue.length!==cells.length) return {valid:false,reason:'disconnected'};
  const ids = new Map(frames.map(([, ,n],i)=>[n,i]));
  if (ids.size!==cells.length) return {valid:false,reason:'overlap'};

  const corners = new Map();
  const edges = new Map();
  const faces = frames.map(([u,v,n],i)=>{
    const toward=[u,v,-u,-v];
    for (let k=0;k<4;k++) {
      const vertex=key(sorted([n,toward[k],toward[(k+1)%4]]));
      const edge=key(sorted([n,toward[k]]));
      if (!corners.has(vertex)) corners.set(vertex,[]);
      corners.get(vertex).push(i);
      if (!edges.has(edge)) edges.set(edge,[]);
      edges.get(edge).push({face:i,side:directions[k]});
    }
    return {cell:[...cells[i]], opposite:ids.get(-n)??null,
      arrows:Object.fromEntries(directions.map((dir,k)=>[dir,ids.get(toward[k])??null]))};
  });
  return {valid:true,closed:cells.length===6,faces,edges:[...edges.values()],vertices:[...corners.values()]};
}

export function netCatalog() {
  const open=[], hex=new Map();
  for (const id of PIECE_IDS) {
    const cells=masterCells(id);
    if (foldNet(cells).valid) open.push(id);
    const occupied=new Set(cells.map(key));
    for (const [r,c] of cells) for (const [dr,dc] of moves) {
      const add=[r+dr,c+dc];
      if (occupied.has(key(add))) continue;
      const canonical=orientations([...cells,add],'free').map(o=>shapeKey(o.cells)).sort()[0];
      if (!hex.has(canonical)) hex.set(canonical,new Set());
      hex.get(canonical).add(id);
    }
  }
  const hexominoes=[...hex].map(([s,parents])=>{
    const cells=JSON.parse(s);
    return {cells,parents:[...parents],foldable:foldNet(cells).valid};
  });
  return {open, hexominoes, nets:hexominoes.filter(h=>h.foldable)};
}

// [top,bottom,front,back,right,left], front faces the student.
// R rolls right. U rolls away from the student. Both turn through a quarter circle.
export const initialDie=Object.freeze([1,6,5,2,3,4]);
export function roll(die,move) {
  if (!Array.isArray(die)||die.length!==6||new Set(die).size!==6||
      !die.every(n=>Number.isInteger(n)&&n>=1&&n<=6)) throw new TypeError('1~6을 한 번씩 배치하세요.');
  const [t,b,f,k,r,l]=die;
  switch (move) {
    case 'R':return [l,r,f,k,t,b];
    case 'L':return [r,l,f,k,b,t];
    case 'U':return [f,k,b,t,r,l];
    case 'D':return [k,f,t,b,r,l];
    default:throw new RangeError('허용 방향은 R, L, U, D입니다.');
  }
}
export function dieOrientations(die=initialDie) {
  const seen=new Map([[key(die),[...die]]]);
  for (const current of seen.values()) {
    for (const m of 'RU') {
      const next=roll(current,m);
      if (!seen.has(key(next))) seen.set(key(next),next);
    }
  }
  return [...seen.values()];
}

export function rollPaths({n=2,catalan=false,die=initialDie}={}) {
  integer(n,1,6);
  if (typeof catalan!=='boolean') throw new TypeError('대각선 규칙을 확인하세요.');
  const routes=[];
  function walk(right,up,path) {
    if (right===n && up===n) routes.push(path);
    if (right<n) walk(right+1,up,path+'R');
    if (up<n) walk(right,up+1,path+'U');
  }
  if (catalan) {
    const {paths,truncated}=enumeratePaths({n,side:'row<=col'},{limit:1000});
    if (truncated) throw new RangeError('경로 일부만 계산되었습니다.');
    for (const s of paths) routes.push(s.replaceAll('D','U'));
  } else walk(0,0,'');
  const paths=routes.map(path=>{
    const direction=[...path].reduce(roll,die);
    const [top,,front,,right]=direction;
    return {path,direction,top,front,right};
  });
  return {paths, tops:sorted(new Set(paths.map(p=>p.top))),
    orientations:new Set(paths.map(p=>key(p.direction))).size};
}

export function surfaceRoutes(a,b,c) {
  for (const n of [a,b,c]) integer(n,1,1000000);
  const routes=[[a+b,c],[a+c,b],[b+c,a]].map(([width,height])=>
    ({width,height,lengthSquared:width**2+height**2}));
  const minimum=Math.min(...routes.map(v=>v.lengthSquared));
  return {routes, shortest:routes.filter(v=>v.lengthSquared===minimum)};
}

// top rows are ordered front to back. front/right give the column maxima.
export function reconstruct({top,front,right}) {
  if (![front,right,top].every(Array.isArray)) throw new TypeError('세 방향의 그림이 필요합니다.');
  const w=integer(front.length,1,3),d=integer(right.length,1,3);
  if (top.length!==d || !top.every(row=>Array.isArray(row)&&row.length===w&&row.every(v=>v===0||v===1)))
    throw new TypeError('위에서 본 모양을 0과 1로 표시하세요.');
  for (const v of [...front,...right]) integer(v,0,3);
  const height=Math.max(...front,...right);
  const silhouette=profile=>Array.from({length:height},(_,i)=>profile.map(v=>Number(v>=height-i)));
  const masks={top,front:silhouette(front),right:silhouette(right)};
  const heights=top.map(row=>row.slice());
  const results=[];
  function fill(i) {
    if (i===d*w) {
      // Prune candidates before building the three projections.
      if (heights.some((row,y)=>Math.max(...row)!==right[y])||
          front.some((v,x)=>Math.max(...heights.map(row=>row[x]))!==v)) return;
      const board=createBoard({width:w,depth:d,maxHeight:3,heights});
      if (matchesViews(board,masks)) results.push({heights:board.heights,count:countCubes(board)});
      return;
    }
    const y=Math.floor(i/w),x=i%w;
    if (!top[y][x]) {fill(i+1);return;}
    for (let h=1;h<=Math.min(front[x],right[y]);h++) {heights[y][x]=h;fill(i+1);}
  }
  fill(0);
  return results;
}
