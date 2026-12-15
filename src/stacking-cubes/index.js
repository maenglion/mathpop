// 쌓기나무: 단위 정육면체. x=가로, y=깊이, z=높이. 바닥 z=0.
// 각 열에 빈 공간이 없는 높이 배열을 단일 상태로 사용한다. 함수는 기존 상태를 변경하지 않는다.
function dimension(n,name) {
  if(!Number.isInteger(n)||n<1||n>30)throw new RangeError(name+" must be 1..30");
  return n;
}
export function createBoard({width,depth,maxHeight=20,heights}){
  dimension(width,"width");dimension(depth,"depth");dimension(maxHeight,"maxHeight");
  const h=heights??Array.from({length:depth},()=>Array(width).fill(0));
  if(!Array.isArray(h)||h.length!==depth||!h.every(r=>Array.isArray(r)&&r.length===width&&
    r.every(v=>Number.isInteger(v)&&v>=0&&v<=maxHeight)))throw new RangeError("invalid heights");
  return {width,depth,maxHeight,heights:h.map(r=>[...r])};
}
function inside(board,x,y){
  return Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<board.width&&y>=0&&y<board.depth;
}
export function listCubes(board){
  const result=[];
  for(let y=0;y<board.depth;y++)for(let x=0;x<board.width;x++)
    for(let z=0;z<board.heights[y][x];z++)result.push({x,y,z});
  return result;
}
export function addCube(board,{x,y,z}){
  if(!inside(board,x,y))return {ok:false,reason:"outside",board};
  const top=board.heights[y][x];
  if(z!==undefined&&z!==top)return {ok:false,reason:"unsupported-or-occupied",board};
  if(top>=board.maxHeight)return {ok:false,reason:"height-limit",board};
  const next=createBoard(board);next.heights[y][x]++;
  return {ok:true,board:next,added:{x,y,z:top}};
}
// 아래 조각 제거 정책: 기본 settle(윗조각이 한 칸씩 내려옴), reject(맨 위만 제거).
export function removeCube(board,{x,y,z},{policy="settle"}={}){
  if(!["settle","reject"].includes(policy))throw new RangeError("invalid remove policy");
  if(!inside(board,x,y)||!Number.isInteger(z)||z<0||z>=board.heights[y][x])
    return {ok:false,reason:"missing",board};
  const top=board.heights[y][x]-1;
  if(policy==="reject"&&z!==top)return {ok:false,reason:"supports-other-cubes",board};
  const next=createBoard(board);next.heights[y][x]--;
  const moved=[];
  for(let i=z+1;i<=top;i++)moved.push({from:{x,y,z:i},to:{x,y,z:i-1}});
  return {ok:true,board:next,removed:{x,y,z},moved};
}
export const countCubes=board=>board.heights.flat().reduce((a,b)=>a+b,0);

// 정투영 5면. top: 행 y, 열 x. front: y<0, back: y>depth.
// right: x>width, left: x<0. 측면은 최대 높이를 기준으로 위에서 아래로 표시.
// visible[row][col]은 해당 방향에서 보이는 첫 정육면체의 좌표 또는 null.
export function project(board,direction){
  const {width,depth}=board;
  if(!["top","front","back","left","right"].includes(direction))throw new RangeError("invalid view");
  const height=Math.max(0,...board.heights.flat());
  const rows=direction==="top"?depth:height;
  const cols=["top","front","back"].includes(direction)?width:depth;
  const visible=Array.from({length:rows},()=>Array(cols).fill(null));
  const rank=({x,y,z})=>({top:-z,front:y,back:-y,left:x,right:-x})[direction];
  for(const cube of listCubes(board)){
    const {x,y,z}=cube;
    let r=height-1-z,c=x;
    if(direction==="top"){r=y;c=x;}
    if(direction==="back")c=width-1-x;
    if(direction==="right")c=y;
    if(direction==="left")c=depth-1-y;
    if(visible[r][c]===null||rank(cube)<rank(visible[r][c]))visible[r][c]=cube;
  }
  return {direction,rows,cols,visible,mask:visible.map(row=>row.map(c=>c?1:0))};
}
export function removeFromView(board,direction,row,col,options){
  const p=project(board,direction).visible[row]?.[col];
  return p?removeCube(board,p,options):{ok:false,reason:"no-visible-cube",board};
}

// 일반 3D 카메라의 클릭 ray: origin, direction은 [x,y,z] 세계좌표.
// 첫 번째로 부딪힌 큐브만 선택. 화면 위치에 3D ray를 계산하는 부분은 UI 책임.
function intersect(origin,direction,cube){
  const low=[cube.x,cube.y,cube.z],high=low.map(v=>v+1);
  let near=-Infinity,far=Infinity,nearNormal=null,farNormal=null;
  for(let k=0;k<3;k++){
    const o=origin[k],d=direction[k];
    if(Math.abs(d)<1e-12){if(o<low[k]||o>high[k])return null;continue;}
    let a=(low[k]-o)/d,b=(high[k]-o)/d;
    let na=-1,nb=1;
    if(a>b){[a,b]=[b,a];[na,nb]=[nb,na];}
    if(a>near){near=a;nearNormal=[0,0,0];nearNormal[k]=na;}
    if(b<far){far=b;farNormal=[0,0,0];farNormal[k]=nb;}
    if(near>far)return null;
  }
  if(far<0) return null;
  return near>=0?{t:near,normal:nearNormal}:{t:far,normal:farNormal};
}
export function pickCube(board,origin,direction){
  if(![origin,direction].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))||
    Math.hypot(...direction)===0)throw new TypeError("invalid ray");
  let hit=null;
  for(const cube of listCubes(board)){
    const h=intersect(origin,direction,cube);
    if(h&&(!hit||h.t<hit.t))hit={cube,...h};
  }
  return hit?{...hit,distance:hit.t*Math.hypot(...direction)}:null;
}
export function removeFromRay(board,origin,direction,options){
  const hit=pickCube(board,origin,direction);
  return hit?removeCube(board,hit.cube,options):{ok:false,reason:"no-hit",board};
}
// 목표 모양 또는 보이는 투영으로 채점. 행렬 크기 및 내용까지 일치해야 한다.
export function matchesHeights(board,targetHeights){
  return Array.isArray(targetHeights)&&targetHeights.length===board.depth&&
    targetHeights.every((row,y)=>Array.isArray(row)&&row.length===board.width&&
      row.every((v,x)=>v===board.heights[y][x]));
}
export function matchesViews(board,targets){
  if (!targets || typeof targets !== "object" || Object.keys(targets).length===0) return false;
  return Object.entries(targets).every(([view,mask])=>{
    const actual=project(board,view).mask;
    return Array.isArray(mask)&&mask.length===actual.length&&mask.every((row,r)=>Array.isArray(row)&&
      row.length===actual[r].length&&row.every((v,c)=>v===actual[r][c]));
  });
}
