import {board, integer, uniqueIndices} from './grid.js';
import {orientations, shapeKey} from '../pentomino/shapes.js';

const sub = ([r,c],[s,d]) => [r-s,c-d];
const cross = ([r,c],[s,d]) => r*d - c*s;
const gcd = (a,b) => b ? gcd(b,a%b) : a;
const compare = (a,b) => a[0]-b[0] || a[1]-b[1];

// Edges follow the convex hull. The order in which a child clicks does not matter.
function hull(points) {
  function chain(list) {
    const out = [];
    for (const p of list) {
      while (out.length > 1 &&
        cross(sub(out.at(-1),out.at(-2)), sub(p,out.at(-1))) <= 0) out.pop();
      out.push(p);
    }
    return out.slice(0,-1);
  }
  const sorted = [...points].sort(compare);
  return [...chain(sorted), ...chain(sorted.reverse())];
}

function edges(h) {
  return h.map((p,i) => sub(h[(i+1)%h.length],p));
}

function parallelPairs(h) {
  if (h.length !== 4) return [];
  const e = edges(h);
  return [0,1].filter(i => cross(e[i],e[i+2]) === 0).map(i => [i,i+2]);
}

export function describePegs({size, points}) {
  const grid = board('peg', size);
  uniqueIndices(grid, points);
  if (![3,4].includes(points.length)) throw new RangeError('점 세 개 또는 네 개를 선택하세요.');
  const vertices = hull(points);
  if (vertices.length !== points.length) return {valid:false, reason:'not-strictly-convex'};
  const e = edges(vertices);
  const twiceArea = Math.abs(vertices.reduce((n,v,i) => n + cross(v,e[i]), 0));
  const boundary = e.reduce((n,[r,c]) => n + gcd(Math.abs(r),Math.abs(c)),0);
  const lengths2 = e.map(([r,c]) => r*r+c*c);
  const parallel = parallelPairs(vertices);
  const right = e[0][0]*e[1][0] + e[0][1]*e[1][1] === 0;
  const rectangle = parallel.length === 2 && right;
  return {valid:true, vertices, parallel, rectangle, square:rectangle && lengths2[0]===lengths2[1],
    area:twiceArea/2, boundary, interior:(twiceArea-boundary+2)/2, lengths2,
    perimeter:lengths2.reduce((n,k) => n+Math.sqrt(k),0)};
}

export const equivalences = ['position','translate','rotate','reflect'];
function classKey(points, mode) {
  if (mode==='position') return JSON.stringify([...points].sort(compare));
  if (mode==='translate') return shapeKey(points);
  return orientations(points,mode==='rotate'?'one-sided':'free').map(o=>shapeKey(o.cells)).sort()[0];
}

// Grouping by board symmetries is distinct from an arbitrary change of lattice basis.
export function trapezoids({size, equivalence}) {
  integer(size, 2, 5);
  if (!equivalences.includes(equivalence)) throw new RangeError('같은 도형의 기준을 선택해 주세요.');
  const {coords:p} = board('peg',size);
  const classes = new Map();
  for (let a=0; a<p.length-3; a++)
    for (let b=a+1; b<p.length-2; b++)
      for (let c=b+1; c<p.length-1; c++)
        for (let d=c+1; d<p.length; d++) {
          const h = hull([p[a],p[b],p[c],p[d]]);
          if (parallelPairs(h).length!==1) continue;
          const key = classKey(h,equivalence);
          if (!classes.has(key)) classes.set(key, {vertices:h, multiplicity:0});
          classes.get(key).multiplicity++;
        }
  return [...classes.values()];
}
