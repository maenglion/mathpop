// Each move has a unique string id. A transition returns the new board,
// and outcome (win/lose) only if the mover has just ended the game.
const assert=(ok)=>{if(!ok)throw new RangeError('게임 규칙을 확인해 주세요.');};
const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const fields=(obj,allowed)=>assert(Object.keys(obj).every(k=>allowed.includes(k)));
const range=n=>Array.from({length:n},(_,i)=>i);

function count(spec){
  fields(spec,['kind','target','max','lastWins']);
  const {target=31,max=3,lastWins=false}=spec;
  assert(int(target,2,200)&&int(max,1,10)&&typeof lastWins==='boolean');
  return {
    spec:{kind:'count',target,max,lastWins}, initial:0,
    moves:s=>range(Math.min(max,target-s)).map(i=>{
      const next=s+i+1;
      return {id:String(i+1),next,outcome:next===target?(lastWins?'win':'lose'):null};
    }),
    winning:s=>(target-s-Number(!lastWins))%(max+1)!==0,
    clues:(s,m)=>[
      lastWins?'마지막 수를 내가 말하려면 바로 전 차례엔 어디서 멈추면 좋을까?':
        '상대가 마지막 수를 말하도록 하려면 어디서 멈추면 좋을까?',
      '상대가 말한 개수와 내가 말할 개수를 합쳐 '+(max+1)+'개로 맞춰 봐.',
      '이 차례에는 '+m.id+'개를 말해 '+m.next+'에서 멈춰 봐.'
    ]
  };
}
function chomp(spec){
  fields(spec,['kind','rows','cols']);
  const {rows=3,cols=4}=spec;
  assert(int(rows,1,7)&&int(cols,1,7));
  // Non-increasing row lengths. There are at most C(14,7) shapes.
  const moves=s=>s.flatMap((n,r)=>range(n).map(c=>({
    id:r+','+c,next:s.map((w,i)=>i<r?w:Math.min(c,w)),
    outcome:!r&&!c?'lose':null
  })));
  const table=new Map();
  function winning(s){
    const k=s.join(',');
    if(!table.has(k))table.set(k,moves(s).some(m=>!m.outcome&&!winning(m.next)));
    return table.get(k);
  }
  return {spec:{kind:'chomp',rows,cols},initial:Array(rows).fill(cols),moves,winning,
    clues:(s,m)=>{
      const [r,c]=m.id.split(',').map(Number);
      return ['독칸만 상대에게 남기려면 어떤 모양을 만들 수 있을까?',
        '위에서 '+(r+1)+'번째 줄에서 한 칸을 골라 남는 모양을 비교해 봐.',
        (r+1)+'행 '+(c+1)+'열을 눌러 봐. 상대가 어느 칸을 고를 수 있을까?'];
    }};
}
function nim(spec){
  fields(spec,['kind','heaps']);
  const {heaps=[2,3,4]}=spec;
  assert(Array.isArray(heaps)&&int(heaps.length,1,6)&&Array.from(heaps).every(n=>int(n,0,20))&&heaps.some(Boolean));
  const xor=s=>s.reduce((x,n)=>x^n,0);
  return {spec:{kind:'nim',heaps:heaps.slice()},initial:heaps.slice(),
    moves:s=>s.flatMap((n,i)=>range(n).map(j=>{
      const next=s.map((v,k)=>i===k?v-j-1:v);
      return {id:i+','+(j+1),next,outcome:next.some(Boolean)?null:'win'};
    })),
    winning:s=>xor(s)!==0,
    clues:(s,m)=>{
      const [i,n]=m.id.split(',').map(Number);
      return [s.filter(Boolean).length===1?'한 번에 몇 개까지 가져갈 수 있을까?':s.filter(Boolean).length===2?'두 더미의 돌 수를 같게 만들 수 있을까?':
        '상대가 한 더미에서 가져가면 다른 더미에서 어떻게 맞설 수 있을까?',
        (i+1)+'번째 더미의 돌을 줄여서 남는 모양을 비교해 봐.',
        (i+1)+'번째 더미에서 '+n+'개를 가져가 봐.'];
    }};
}
export function rulesFor(spec){
  switch(spec?.kind){
    case 'count':return count(spec);
    case 'chomp':return chomp(spec);
    case 'nim':return nim(spec);
    default:throw new TypeError('지원하지 않는 게임입니다.');
  }
}
