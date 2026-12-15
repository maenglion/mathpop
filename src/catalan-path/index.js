// MathPop 카탈란 경로: n×n 정사각 격자의 단조 경로.
// 좌표 [row,col] (0부터), R=[0,1], D=[1,0].
// 기본 허용 영역 row <= col. 반대 방향 문제는 row>=col.
const MOVES = Object.freeze({R:[0,1],D:[1,0]});
function validateOptions({n,side="row<=col",blocked=[]}) {
  if(!Number.isInteger(n)||n<0||n>200) throw new RangeError("n must be 0..200");
  if(!["row<=col","row>=col"].includes(side)) throw new RangeError("invalid side");
  if(!Array.isArray(blocked)||!blocked.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isInteger(v)&&v>=0&&v<=n)))
    throw new RangeError("invalid blocked vertices");
  const holes=new Set(blocked.map(p=>p.join(",")));
  if(holes.size!==blocked.length) throw new RangeError("duplicate blocked vertex");
  return {n,side,holes};
}
function allowed(r,c,{n,side,holes}) {
  return r>=0&&c>=0&&r<=n&&c<=n&&(side==="row<=col"?r<=c:r>=c)&&!holes.has([r,c].join(","));
}
function table(opts){
  const {n}=opts;
  const dp=Array.from({length:n+1},()=>Array(n+1).fill(0n));
  for(let r=n;r>=0;r--) for(let c=n;c>=0;c--) {
    if(!allowed(r,c,opts))continue;
    dp[r][c]=(r===n&&c===n)?1n:(dp[r+1]?.[c]??0n)+(dp[r]?.[c+1]??0n);
  }
  return dp;
}
export function catalanNumber(n){
  validateOptions({n});
  let c=1n;
  for(let k=0n;k<BigInt(n);k++) c=c*2n*(2n*k+1n)/(k+2n);
  return c;
}
// 장애물·대각선 조건을 반영하여 정확한 경우의 수를 BigInt로 반환.
export function countPaths(options){
  const opts=validateOptions(options);
  return table(opts)[0][0];
}
// 이용자 경로 검증. 유효한 중간 단계와 완성된 경로를 구분하고 남은 경로 수를 계산.
export function analyzePath(options,steps){
  const opts=validateOptions(options);
  if(!Array.isArray(steps)&&typeof steps!=="string") throw new TypeError("steps must be string or array");
  const seq=[...steps]; const dp=table(opts);let r=0,c=0;
  const vertices=[[0,0]];
  if(!allowed(r,c,opts))return {valid:false,complete:false,error:"blocked-start",vertices,remainingCount:0n};
  for(let i=0;i<seq.length;i++){
    const move=Object.hasOwn(MOVES,seq[i])?MOVES[seq[i]]:null;
    if(!move)return {valid:false,complete:false,error:"invalid-move",errorIndex:i,vertices,remainingCount:0n};
    const nr=r+move[0],nc=c+move[1];
    if(!allowed(nr,nc,opts))return {valid:false,complete:false,error:"outside-allowed-area",errorIndex:i,vertices,remainingCount:0n};
    [r,c]=[nr,nc];vertices.push([r,c]);
  }
  return {valid:true,complete:r===opts.n&&c===opts.n,vertices,position:[r,c],remainingCount:dp[r][c]};
}
export function nextMoves(options,steps){
  const a=analyzePath(options,steps);
  if(!a.valid||a.complete)return [];
  return Object.keys(MOVES).map(move=>({move,...analyzePath(options,[...steps,move])}))
    .filter(x=>x.valid).map(x=>({move:x.move,position:x.position,remainingCount:x.remainingCount}));
}
// 교사용 해답 생성: 지수적 전체 열거 대신 명시적인 제한.
export function enumeratePaths(options,{limit=100}={}){
  if(!Number.isInteger(limit)||limit<0||limit>10000)throw new RangeError("invalid limit");
  const opts=validateOptions(options),dp=table(opts),paths=[];
  function walk(r,c,path){
    if(paths.length>=limit||!allowed(r,c,opts)||dp[r][c]===0n)return;
    if(r===opts.n&&c===opts.n){paths.push(path);return;}
    walk(r,c+1,path+"R");walk(r+1,c,path+"D");
  }
  walk(0,0,"");
  return {paths,total:dp[0][0],truncated:BigInt(paths.length)<dp[0][0]};
}
