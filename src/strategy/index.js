import {rulesFor} from './rules.js';

const other=who=>who==='student'?'bot':'student';
const copy=value=>structuredClone(value);
function choices(rules,state){
  return rules.moves(state).map(m=>({...m,winning:m.outcome?m.outcome==='win':!rules.winning(m.next)}));
}
function guard(condition,text){if(!condition)throw new RangeError(text);}

// The UI only sees the current board and legal moves while a match is live.
// Records contain actual moves, never RNG seeds or a pre-filled solution.
export function createMatch(spec,{first='student',level='beginner',slipRate=.35}={}){
  const rules=rulesFor(spec);
  guard(['student','bot'].includes(first)&&['beginner','master'].includes(level),'선후공과 난이도를 확인하세요.');
  guard(Number.isFinite(slipRate)&&slipRate>=0&&slipRate<=1,'연습 확률은 0~1로 지정하세요.');
  if(level==='master')slipRate=0;
  const history=[];
  let state=rules.initial,turn=first,winner=null;
  function view(){
    return copy({state,turn,winner,turnNumber:history.length+1,
      legal:winner?[]:rules.moves(state).map(m=>m.id)});
  }
  function apply(id){
    guard(!winner,'이미 끝난 판입니다.');
    const move=rules.moves(state).find(m=>m.id===id);
    guard(move,'둘 수 없는 수입니다.');
    history.push({number:history.length+1,player:turn,before:state,id,after:move.next});
    state=move.next;
    if(move.outcome)winner=move.outcome==='win'?turn:other(turn);
    turn=winner?null:other(turn);
    return view();
  }
  function play(id){
    guard(turn==='student','학생 차례를 기다려 주세요.');
    return apply(id);
  }
  function bot(random=Math.random){
    guard(turn==='bot','봇 차례를 확인하세요.');
    function sample(){
      const n=random();guard(Number.isFinite(n)&&n>=0&&n<1,'난수 범위를 확인하세요.');return n;
    }
    const all=choices(rules,state);
    const best=all.filter(m=>m.winning);
    const weaker=all.filter(m=>!m.winning&&!m.outcome);
    // Never throw a game by deliberately eating poison or saying a losing last number.
    const slip=slipRate>0&&best.length&&weaker.length&&sample()<slipRate;
    const pool=slip?weaker:best.length?best:weaker.length?weaker:all;
    return apply(pool[pool.length===1?0:Math.floor(sample()*pool.length)].id);
  }
  function review(){
    guard(winner,'판이 끝나면 복기할 수 있어요.');
    const turns=history.map(row=>{
      const options=choices(rules,row.before);
      const possible=options.filter(m=>m.winning);
      const status=!possible.length?'no-forced-win':possible.some(m=>m.id===row.id)?'kept':'missed';
      return {...row,status};
    });
    const firstMissed=turns.find(t=>t.player==='student'&&t.status==='missed')?.number??null;
    return copy({winner,firstMissed,turns});
  }
  function hint(number,step=1){
    guard(Number.isInteger(step)&&step>=1&&step<=3,'힌트는 1~3단계입니다.');
    const row=review().turns[number-1];
    guard(Number.isInteger(number)&&row?.player==='student','학생 차례를 선택하세요.');
    if(row.status!=='missed')return null;
    const alternative=choices(rules,row.before).find(m=>m.winning);
    return {step,text:rules.clues(row.before,alternative)[step-1],
      ...(step===3?{move:alternative.id}:{})};
  }
  function record(){
    return copy({version:1,activity:'strategy',rules:rules.spec,first,level,slipRate,moves:history.map(t=>t.id)});
  }
  function retry(number){
    guard(Number.isInteger(number)&&history[number-1]?.player==='student','다시 둘 학생 차례를 선택하세요.');
    const data=record();
    return replayMatch({...data,moves:data.moves.slice(0,number-1)});
  }
  return {view,play,bot,review,hint,record,retry,
    // Only replay recorded legal moves. These are observations, not checked claims about who played.
    [restore]:apply};
}
const restore=Symbol('restore');
export function replayMatch(record){
  guard(record?.version===1&&record.activity==='strategy'&&Array.isArray(record.moves)
    &&record.moves.length<=200&&['student','bot'].includes(record.first)
    &&['beginner','master'].includes(record.level)&&Number.isFinite(record.slipRate),'기록을 확인하세요.');
  const match=createMatch(record.rules,record);
  for(const id of record.moves)match[restore](id);
  return match;
}
