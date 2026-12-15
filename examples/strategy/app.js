import {createMatch} from '../../src/strategy/index.js';
const $=id=>document.getElementById(id);
const games={count:{kind:'count',target:31},short:{kind:'count',target:29},chomp:{kind:'chomp',rows:3,cols:4},nim:{kind:'nim',heaps:[2,3,5]}};
let en=false,match,selected=null,hintStep=0,timer;
const previous=[];
const tr=(ko,eng)=>en?eng:ko;
function options(id,labels,title){
  const el=$(id),value=el.value;
  el.setAttribute('aria-label',title);
  el.replaceChildren(...Object.entries(labels).map(([k,v])=>new Option(v,k)));
  if(Object.hasOwn(labels,value))el.value=value;
}
function translate(){
  document.documentElement.lang=en?'en':'ko';
  $('language').textContent=tr('English','한국어');
  options('game',{count:tr('31 말하기','Count to 31'),short:tr('29 말하기','Count to 29'),
    chomp:tr('초콜릿 쪼개기','Chocolate grid'),nim:tr('여러 더미 님','Nim')},tr('게임','Game'));
  options('level',{beginner:tr('연습','Practice'),master:tr('마스터','Master')},tr('난이도','Level'));
  options('first',{student:tr('내가 먼저','I go first'),bot:tr('상대가 먼저','Bot goes first')},tr('선후공','First player'));
  $('reset').textContent=tr('새 판','New game');$('historyTitle').textContent=tr('실제 둔 순서','Move history');
  $('save').textContent=tr('기록 저장','Save moves');$('retry').textContent=tr('여기서 다시 두기','Retry this turn');
  $('original').textContent=tr('다시 두기 전 판으로','Back to previous game');
}
function button(id,text,enabled){
  const el=document.createElement('button');el.textContent=text;el.disabled=!enabled;
  el.onclick=()=>{if(el.disabled)return;match.play(id);refresh();};
  return el;
}
function board(spec,state,records,live){
  const area=$('board'),bar=$('moves');area.replaceChildren();bar.replaceChildren();
  const {kind,target}=spec;
  if(kind==='count'){
    const line=document.createElement('div');line.className='numbers';
    const owners=records.flatMap(t=>Array(Number(t.id)).fill(t.player));
    for(let n=1;n<=target;n++){
      const cell=document.createElement('span');cell.textContent=n;
      cell.className=(owners[n-1]||'')+(n===target?' last':'');
      line.append(cell);
    }
    area.append(line);
    if(live)for(const id of match.view().legal){
      const words=Array.from({length:Number(id)},(_,k)=>state+k+1).join(' · ');
      const b=button(id,words,true);b.className='solid';bar.append(b);
    }
  }else if(kind==='chomp'){
    const grid=document.createElement('div');grid.className='choc';
    const cells=[];
    for(let r=0;r<spec.rows;r++)for(let c=0;c<spec.cols;c++){
      if(c>=state[r]){grid.append(document.createElement('div'));continue;}
      const b=button(r+','+c,r||c?(r+1)+'·'+(c+1):'×',live);
      if(!r&&!c)b.className='poison';
      b.setAttribute('aria-label',tr((r+1)+'행 '+(c+1)+'열','Row '+(r+1)+', column '+(c+1)));
      b.onpointerenter=b.onfocus=()=>{if(live)for(const v of cells)v.b.classList.toggle('mark',v.r>=r&&v.c>=c);};
      b.onpointerleave=b.onblur=()=>{for(const v of cells)v.b.classList.remove('mark');};
      cells.push({r,c,b});grid.append(b);
    }
    area.append(grid);
  }else{
    state.forEach((n,i)=>{
      const row=document.createElement('div');row.className='heap';
      const label=document.createElement('b');label.textContent='ABC'[i];row.append(label);
      if(!n)row.append('—');
      const stones=[];
      for(let k=1;k<=n;k++){
        const b=button(i+','+k,k,live);
        b.setAttribute('aria-label',tr('ABC'[i]+'에서 '+k+'개 가져가기','Take '+k+' from '+'ABC'[i]));
        b.onpointerenter=b.onfocus=()=>{if(live)stones.forEach((v,j)=>v.classList.toggle('mark',j<k));};
        b.onpointerleave=b.onblur=()=>stones.forEach(v=>v.classList.remove('mark'));
        row.append(b);stones.push(b);
      }
      area.append(row);
    });
  }
}
function name(player){return player==='student'?tr('나','Me'):tr('상대','Bot');}
function label(t,kind){
  const [i,n]=t.id.split(',').map(Number);
  if(kind==='count')return Array.from({length:i},(_,k)=>t.before+k+1).join(' · ');
  if(kind==='chomp')return tr((i+1)+'행 '+(n+1)+'열','R'+(i+1)+' C'+(n+1));
  return 'ABC'[i]+' − '+n;
}
function englishHint(row,spec,step){
  if(step===1)return {count:'Where could you stop to leave just the last number?',chomp:'What shape could leave only the red square for the other player?',nim:'Can you leave a position where you can match the other player’s moves?'}[spec.kind];
  const move=match.hint(row.number,3).move;
  if(step===3)return 'Try this move — '+label({...row,id:move},spec.kind)+'.';
  const i=Number(move.split(',')[0]);
  return {count:'Try making each pair of turns add up to '+(spec.max+1)+'.',
    chomp:'Compare the squares in row '+(i+1)+'.',nim:'Try reducing pile '+'ABC'[i]+'.'}[spec.kind];
}
function draw(){
  const {state,turn,winner}=match.view(),{rules,first,moves}=match.record();
  const {kind,target}=rules;
  const over=!!winner;
  let count=0;
  const rows=over?match.review().turns:moves.map((id,i)=>{
    const before=count;if(kind==='count')count+=Number(id);
    return {id,number:i+1,player:i%2===0?first:first==='student'?'bot':'student',before};
  });
  const view=selected==null?null:rows[selected-1];
  $('heading').textContent=$('game').selectedOptions[0].textContent;
  $('instructions').textContent={
    count:tr('한 번에 1~3개씩 말해요. '+target+'을 말하면 져요.','Say 1–3 numbers per turn. Whoever says '+target+' loses.'),
    chomp:tr('누른 칸부터 오른쪽 아래까지 사라져요. 빨간 × 칸을 고르면 져요.','Take a square and everything below and to its right. Take the red × and you lose.'),
    nim:tr('한 더미의 숫자를 눌러 그만큼 가져가요. 마지막 돌을 가져가면 이겨요.','Choose how many stones to take from one pile. Take the last stone to win.')
  }[kind];
  $('badge').textContent=over?(winner==='student'?tr('내가 이겼어요','You won'):tr('상대가 이겼어요','Bot won')):
    turn==='student'?tr('내 차례','Your turn'):tr('상대 차례','Bot’s turn');
  board(rules,view?view.before:state,view?rows.slice(0,selected-1):rows,turn==='student');
  $('original').hidden=!previous.length;$('save').hidden=!over;$('question').hidden=!over;
  $('how').textContent=over?tr('차례를 누르면 그 수를 두기 직전으로 돌아가요.','Select a turn to inspect the board just before it.'):
    tr('판이 끝나면 한 수씩 다시 살펴봐요.','Review each move after the game.');
  const log=$('records');log.replaceChildren();
  for(const row of rows){
    const b=document.createElement('button');b.className=row.player+(row===view?' active':'');
    const num=document.createElement('span');num.textContent=row.number;
    b.append(num,name(row.player)+'　'+label(row,kind));b.disabled=!over;
    if(row.status==='missed'&&row.player==='student'){
      const mark=document.createElement('b');mark.textContent=tr('비교','Try again');b.append(mark);
    }
    b.onclick=()=>{selected=row.number;hintStep=0;draw();};log.append(b);
  }
  const last=rows.at(-1);
  $('tip').textContent=view?tr(view.number+'번째 선택 직전','Before move '+view.number):last?name(last.player)+'　'+label(last,kind):tr('첫 수를 골라 보세요.','Choose the first move.');
  if(over){
    const missed=view?.player==='student'&&view.status==='missed';
    $('hint').hidden=!missed||hintStep>=3;$('retry').hidden=view?.player!=='student';
    $('hint').textContent=tr('힌트 ','Hint ')+(hintStep+1)+' / 3';
    $('status').textContent=missed?tr('이때 다른 선택도 있었어요.','Another move was possible.'):
      view?.player==='bot'?tr('이때 상대가 둔 수를 살펴봐요.','Check what the bot did here.'):
      view?.status==='no-forced-win'?tr('이때는 이기는 수가 보장되지 않아요.','There was no forced win on this turn.'):
      view?tr('이기는 길을 유지했어요.','You kept a winning position.'):tr('놓친 필승 기회가 없었어요.','You missed no winning moves.');
    $('thought').textContent=missed&&hintStep?(en?englishHint(view,rules,hintStep):match.hint(selected,hintStep).text):
      view?name(view.player)+'　'+label(view,kind):tr('선후공을 바꾸면 어떻게 될까요?','What if the other player starts?');
  }
  if(!view)log.scrollTop=log.scrollHeight;
  else log.scrollTop=Math.max(0,log.children[selected-1].offsetTop-log.offsetTop-60);
}
function refresh(){
  clearTimeout(timer);
  if(match.view().winner)selected=match.review().firstMissed;
  draw();
  if(match.view().turn==='bot')timer=setTimeout(()=>{match.bot();refresh();},620);
}
function start(){
  selected=null;hintStep=0;previous.length=0;
  match=createMatch(games[$('game').value],{level:$('level').value,first:$('first').value});refresh();
}
$('language').onclick=()=>{en=!en;translate();draw();};
$('hint').onclick=()=>{if(hintStep<3)hintStep++;draw();};
$('retry').onclick=()=>{previous.push(match);match=match.retry(selected);hintStep=0;selected=null;refresh();};
$('original').onclick=()=>{match=previous.pop();selected=null;hintStep=0;refresh();};
$('save').onclick=()=>{
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(match.record(),null,2)],{type:'application/json'}));
  a.href=url;a.download='MathPop-strategy.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
};
for(const id of ['game','level','first'])$(id).onchange=start;
$('reset').onclick=start;
translate();start();
