import {integer, board, uniqueIndices} from './grid.js';

// Coordinates in the geometry functions below are Cartesian [x,y].
export function stringArt({total=10, divisions=10, rule='sum'}={}) {
  integer(total,1,1000); integer(divisions,2,1000);
  if (!['sum','same'].includes(rule)) throw new RangeError('연결 규칙을 선택해 주세요.');
  return Array.from({length:divisions-1},(_,i)=>{
    const t=(i+1)/divisions, x=total*t, y=rule==='sum'?total-x:x;
    return {from:[0,y],to:[x,0],midpoint:[x/2,y/2],
      contact:rule==='sum'?[x*x/total,y*y/total]:null};
  });
}

// With at most six distinct boundary points, a triple crossing is the only
// possible departure from general position. It replaces 3 crossings by 1
// point of multiplicity 3 (2 extra regions rather than 3).
export function circleRegions(n, layout) {
  integer(n,1,6);
  if (!['regular','general'].includes(layout)) throw new RangeError('점의 배열이 필요합니다.');
  const chords=n*(n-1)/2;
  const pairs=n<4?0:n*(n-1)*(n-2)*(n-3)/24;
  const triple=Number(n===6 && layout==='regular');
  return {chords,interiorPoints:pairs-2*triple,regions:1+chords+pairs-triple};
}

// Fold right onto left and upper onto lower, then undo both folds.
export function unfoldPunch(width,height,x,y) {
  if (![width,height,x,y].every(Number.isFinite) || width<=0 || height<=0 ||
    x<0 || y<0 || x>width/2 || y>height/2) throw new RangeError('접은 종이에서 한 점을 선택하세요.');
  return [...new Set([x,width-x])].flatMap(a=>[...new Set([y,height-y])].map(b=>[a,b]));
}

export function reflectPath({width,height,from,to,walls}) {
  integer(width,1,1000); integer(height,1,1000);
  if (![from,to].every(p=>Array.isArray(p) && p.length===2 && p.every(Number.isFinite) &&
      p[0]>0 && p[0]<width && p[1]>0 && p[1]<height)) throw new RangeError('두 끝점을 직사각형 안에 두세요.');
  const axes={top:[1,height],bottom:[1,0],right:[0,width],left:[0,0]};
  if (!Array.isArray(walls)||walls.length<1||walls.length>2||!walls.every(w=>Object.hasOwn(axes,w)))
    throw new RangeError('반사할 벽을 순서대로 한두 개 선택하세요.');
  const images=[to.slice()];
  for (const wall of [...walls].reverse()) {
    const [i,k]=axes[wall], q=images[0].slice();
    q[i]=2*k-q[i];
    images.unshift(q);
  }
  const points=[from.slice()];
  for (const [j,wall] of walls.entries()) {
    const [i,k]=axes[wall], a=points.at(-1), b=images[j];
    const t=(k-a[i])/(b[i]-a[i]);
    const u=a[1-i]+t*(b[1-i]-a[1-i]);
    const span=i===0 ? height : width;
    if (!(t>0&&t<1&&u>1e-9&&span-u>1e-9)) return null;
    points.push(i===0?[k,u]:[u,k]);
  }
  return points.concat([to.slice()]);
}

export function tileDominoes({rows,cols,removed=[]}) {
  const grid=board('cell',integer(rows,1,20),integer(cols,1,20));
  const holes=new Set(uniqueIndices(grid,removed));
  const black=[],white=[];
  grid.coords.forEach(([r,c],i)=>{
    if (!holes.has(i)) ((r+c)%2===0?black:white).push(i);
  });
  const counts=[black.length,white.length];
  if (black.length!==white.length) return {possible:false,reason:'color-count',counts};
  // An equal color count alone is insufficient. Build a perfect matching.
  const owner=new Map();
  function claim(i,seen) {
    const [r,c]=grid.coords[i];
    for (const [a,b] of [[r-1,c],[r+1,c],[r,c-1],[r,c+1]]) {
      if (a<0||a>=rows||b<0||b>=cols) continue;
      const j=a*cols+b;
      if (holes.has(j)||seen.has(j)) continue;
      seen.add(j);
      if (!owner.has(j) || claim(owner.get(j),seen)) {owner.set(j,i);return true;}
    }
    return false;
  }
  for (const i of black) if (!claim(i,new Set())) return {possible:false,reason:'no-matching',counts};
  return {possible:true,counts,dominoes:[...owner].map(([a,b])=>[grid.coords[a],grid.coords[b]])};
}

// After cutting lengthwise into lanes, identify the two ends with or without reversal.
export function stripLoops({lanes=2,halfTurns}) {
  integer(lanes,1,100); integer(halfTurns,0,100);
  const seen=new Set(),loops=[];
  for (let i=0;i<lanes;i++) {
    if (seen.has(i)) continue;
    const other=halfTurns%2?lanes-1-i:i;
    seen.add(i);seen.add(other);
    loops.push(other===i?[i]:[i,other]);
  }
  return loops;
}

export function kochStage(n) {
  integer(n,0,12);
  // Side 1. Area measured in units of the starting triangle.
  return {sides:3*4**n, perimeter:3*(4/3)**n, areaRatio:1+3/5*(1-(4/9)**n)};
}

export function guarantee(colors, copies) {
  integer(colors,1,1000000);integer(copies,1,1000000);
  return colors*(copies-1)+1;
}

export function switchLights(n) {
  integer(n,1,100000);
  const lights=Array(n+1).fill(false);
  for (let step=1;step<=n;step++) for (let k=step;k<=n;k+=step) lights[k]=!lights[k];
  return lights.flatMap((on,i)=>on?[i]:[]);
}
