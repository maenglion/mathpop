import {PIECE_IDS,masterCells,orientations,shapeKey,checkMode} from "./shapes.js";
import {PRESETS,rotateGrid,gridToPlacements} from "./presets.js";

const indexOf = (r,c,w) => r*w+c;
const validCell = (p,h,w) => Array.isArray(p) && p.length===2 &&
  p.every(Number.isInteger) && p[0]>=0 && p[0]<h && p[1]>=0 && p[1]<w;
function boardInfo(width,height,blocked) {
  if (![width,height].every(v=>Number.isInteger(v)&&v>=1&&v<=60))
    throw new RangeError("width and height must be integers from 1 to 60");
  if(!Array.isArray(blocked)||blocked.some(p=>!validCell(p,height,width)))
    throw new RangeError("invalid blocked cell");
  const holes = new Set(blocked.map(([r,c])=>indexOf(r,c,width)));
  if(holes.size!==blocked.length) throw new RangeError("duplicate blocked cell");
  const area=width*height-holes.size;
  const available=Array.from({length:width*height},(_,i)=>i).filter(i=>!holes.has(i));
  return {holes,area,available};
}
function checkIds(ids) {
  if(!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(id=>!PIECE_IDS.includes(id)))
    throw new RangeError("pieceIds must contain distinct standard pentomino IDs");
}
function modeFor(options) {
  const mode = options.mode ?? (options.flipAllowed===false ? "one-sided" : "free");
  checkMode(mode);
  if (options.flipAllowed!==undefined &&
      (typeof options.flipAllowed!=="boolean" || options.flipAllowed!==(mode==="free")))
    throw new RangeError("mode and flipAllowed disagree");
  return mode;
}
function sameSet(a,b) {return a.length===b.length&&a.every(v=>b.includes(v));}

// 실제 사용자 배치는 저장된 예시 답안과 비교하지 않고 검증한다.
export function validatePlacement(options,placements) {
  const {width,height,blocked=[],pieceIds=PIECE_IDS}=options;
  const mode=modeFor(options);
  checkIds(pieceIds);
  const {holes,area}=boardInfo(width,height,blocked);
  if(!Array.isArray(placements)) throw new TypeError("placements must be an array");
  const used=new Set(), occupied=new Set(), errors=[];
  for(const p of placements) {
    if(!p||!pieceIds.includes(p.id)||used.has(p.id)) {
      errors.push("unknown-or-duplicate-piece"); continue;
    }
    used.add(p.id);
    if(!Array.isArray(p.cells)||p.cells.length!==5||p.cells.some(c=>!validCell(c,height,width))) {
      errors.push("invalid-cells:"+p.id);continue;
    }
    const cells=p.cells.map(([r,c])=>indexOf(r,c,width));
    if(new Set(cells).size!==5 ||
       !orientations(masterCells(p.id),mode).some(o=>shapeKey(o.cells)===shapeKey(p.cells))) {
      errors.push("invalid-shape-or-orientation:"+p.id);continue;
    }
    for(const cell of cells) {
      if(holes.has(cell)) errors.push("blocked-cell:"+p.id);
      else if(occupied.has(cell)) errors.push("overlap:"+p.id);
      else occupied.add(cell);
    }
  }
  return {valid:errors.length===0,complete:errors.length===0&&area>0&&
    occupied.size===area&&used.size===pieceIds.length&&pieceIds.length*5===area,
    filledCells:occupied.size,targetCells:area,placedPieces:used.size,errors};
}

function result(status,data={}) {return {status,...data};}
function solved(placements,width,height,blocked,mode,source,visited) {
  const pieceIds=placements.map(p=>p.id);
  const grid=Array.from({length:height},()=>Array(width).fill("#"));
  for(const p of placements) for(const [r,c] of p.cells) grid[r][c]=p.id;
  return result("solved",{source,width,height,blocked:blocked.map(p=>[...p]),
    mode,flipAllowed:mode==="free",pieceIds,placements,
    solution:grid.map(row=>row.join("")),visited});
}

// board size와 반전 정책에 맞는 검증된 문제를 먼저 찾는다.
// 고정형에서도 validator를 거치므로 회전된 프리셋이 잘못 출제되지 않는다.
export function findPresets(options) {
  const {width,height,blocked=[],pieceIds,excludeIds=[]}=options;
  const mode=modeFor(options);
  if(pieceIds!==undefined) checkIds(pieceIds);
  const {holes}=boardInfo(width,height,blocked);
  const out=[];
  for(const p of PRESETS) {
    let grid=[...p.solution];
    for(let turn=0;turn<4;turn++,grid=rotateGrid(grid)) {
      if(grid.length!==height||grid[0].length!==width) continue;
      const id=turn===0?p.id:p.id+"-r"+turn;
      if(excludeIds.includes(id)) continue;
      const holeSet=new Set(grid.flatMap((row,r)=>Array.from(row,(v,c)=>v==="#"?indexOf(r,c,width):-1)).filter(i=>i>=0));
      if(holes.size!==holeSet.size||[...holes].some(i=>!holeSet.has(i))) continue;
      if(pieceIds&&!sameSet(pieceIds,p.pieceIds)) continue;
      const placements=gridToPlacements(grid);
      if(!validatePlacement({width,height,blocked,pieceIds:p.pieceIds,mode},placements).complete) continue;
      out.push({...solved(placements,width,height,blocked,mode,"preset",0),id});
    }
  }
  // 여러 회전이 같은 정답을 만드는 경우를 제거한다.
  return out.filter((p,i)=>out.findIndex(q=>q.solution.join("|")===p.solution.join("|"))===i);
}

// Exact-cover style MRV: all usable cells exactly once, each physical ID at most once.
// Explicit pieceIds means ALL those pieces must be used; otherwise choose a solvable subset.
// Time/node budget distinguishes incomplete search from proven no-solution.
export function solve(options) {
  const {width,height,blocked=[],pieceIds,maxNodes=250000,timeoutMs=2000,
    preferPresets=true,excludeIds=[]}=options;
  const mode=modeFor(options);
  const pool=pieceIds??PIECE_IDS;
  checkIds(pool);
  const {holes,area,available}=boardInfo(width,height,blocked);
  if(!Number.isInteger(maxNodes)||maxNodes<0||!Number.isFinite(timeoutMs)||timeoutMs<0)
    throw new RangeError("invalid search budget");
  const needed=area/5;
  if(!Number.isInteger(needed)||needed<1||needed>pool.length||
      (pieceIds!==undefined&&needed!==pool.length))
    return result("invalid-board",{reason:"area-or-piece-count",targetCells:area});
  if(preferPresets) {
    const candidate=findPresets({...options,mode,excludeIds})[0];
    if(candidate) return candidate;
  }
  const started=Date.now();
  let visited=0, timedOut=false;
  const pastBudget=()=>Date.now()-started>=timeoutMs;
  if(maxNodes===0||timeoutMs===0) return result("timeout",{visited});
  const byCell=new Map(available.map(i=>[i,[]]));
  const bits=new Map(pool.map((id,i)=>[id,1<<i]));
  for(const id of pool) for(const o of orientations(masterCells(id),mode)) {
    const h=Math.max(...o.cells.map(c=>c[0]))+1,w=Math.max(...o.cells.map(c=>c[1]))+1;
    for(let r=0;r<=height-h;r++) for(let c=0;c<=width-w;c++) {
      if(pastBudget()) return result("timeout",{visited});
      const cells=o.cells.map(([dr,dc])=>[r+dr,c+dc]);
      const indices=cells.map(([rr,cc])=>indexOf(rr,cc,width));
      if(indices.some(i=>holes.has(i))) continue;
      const mask=indices.reduce((a,i)=>a|(1n<<BigInt(i)),0n);
      const p={id,cells,mask,bit:bits.get(id)};
      for(const i of indices) byCell.get(i).push(p);
    }
  }
  const full=available.reduce((a,i)=>a|(1n<<BigInt(i)),0n);
  const trail=[];
  function dfs(occupied,used) {
    if(occupied===full) return true;
    if(visited>=maxNodes||pastBudget()){timedOut=true;return false;}
    visited++;
    let best=null;
    for(const cell of available) {
      if(occupied&(1n<<BigInt(cell))) continue;
      const opts=byCell.get(cell).filter(p=>!(used&p.bit)&&!(occupied&p.mask));
      if(!opts.length) return false;
      if(best===null||opts.length<best.length) best=opts;
      if(best.length===1) break;
    }
    for(const p of best) {
      trail.push(p);
      if(dfs(occupied|p.mask,used|p.bit)) return true;
      trail.pop();
      if(timedOut) return false;
    }
    return false;
  }
  if(!dfs(0n,0)) return result(timedOut?"timeout":"no-solution",{visited});
  return solved(trail.map(({id,cells})=>({id,cells})),width,height,blocked,mode,"solver",visited);
}

// UI에 필요한 공개 문제 상태와 내부 정답을 분리한다. 정답은 자동 배치하지 않는다.
export function createPuzzle(options) {
  const found=solve(options);
  if(found.status!=="solved") return found;
  const {solution,placements,...puzzle}=found;
  return {...puzzle,filledCells:0,targetCells:found.width*found.height-found.blocked.length,
    placedPieces:0,answer:{solution,placements}};
}
