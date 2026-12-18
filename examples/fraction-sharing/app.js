import { shareDisks, sectorPath } from '../../src/fraction-sharing/index.js';

const el = id => document.getElementById(id);
const svg = inside => '<svg viewBox="0 0 100 100" aria-hidden="true">' + inside + '</svg>';
const times = (n, make) => Array.from({length:n}, (_,i) => make(i)).join('');
const frac = (a,b) => '<span class="frac" aria-label="'+b+'분의 '+a+'"><span>'+a+'</span><span>'+b+'</span></span>';
const mixed = (w,a,b) => (w ? String(w) : '') + (a ? frac(a,b) : '');
const math = content => '<span class="math">' + content + '</span>';
const presets = [...document.querySelectorAll('[data-pair]')];

let lesson, stage, selected, history, canReduce;
function init(n,d) {
  lesson=shareDisks(n,d);
  canReduce=lesson.left>0 && lesson.reduced.denominator<d;
  stage=0;
  selected=new Set();
  history=[];
  const wedge=sectorPath(d);
  el('mat').classList.remove('animate');
  el('expression').innerHTML=n+'<span>÷</span>'+d;
  el('question').textContent='원 '+n+'개를 '+d+'명이 똑같이 나누면?';
  el('original').textContent='원 '+n+'개';
  el('slices').textContent='한 원을 '+d+'등분';
  el('step3').hidden=!canReduce;
  for(const p of presets) p.setAttribute('aria-pressed',String(p.dataset.pair===n+','+d));
  const cuts=times(d,i=>'<path d="M50 50 V3" class="cut" transform="rotate('+360*i/d+' 50 50)"/>');
  el('sources').innerHTML=times(n,i=>'<button class="disk" id="disk'+i+'">'+svg(
    '<circle class="unshared" cx="50" cy="50" r="47"/>'+cuts+'<path class="hole" d="'+wedge+'"/>')+'</button>');
  el('targets').innerHTML=times(n,i=>'<div class="slot" id="target'+i+'">'+svg(
    '<path class="guide" d="'+wedge+'"/>')+'</div>');
  el('pieces').innerHTML=times(n,i=>'<div id="piece'+i+'" class="piece">'+svg(
    '<path d="'+wedge+'"/><path class="boundary" d="M50 50 V3"/></svg>')+'</div>');
  for(let i=0;i<n;i++) el('disk'+i).onclick=()=>take([i]);
  const start=Math.min(7, Math.max(1, n-(n+d)%3));
  const choices=Array.from({length:3},(_,i)=>start+i);
  el('options').innerHTML=choices.map(k=>'<button id="option'+k+'">'+k+'개</button>').join('');
  for(const k of choices) el('option'+k).onclick=()=>answer(k);
  render();
  el('mat').getBoundingClientRect();
  el('mat').classList.add('animate');
}

function take(ids) {
  if(stage!==0) return;
  const batch=ids.filter(i=>!selected.has(i));
  if(!batch.length) return;
  history.push(batch);
  for(const i of batch) selected.add(i);
  if(selected.size===lesson.disks) stage=1;
  render();
}

function answer(k) {
  if(stage!==1) return;
  if(k===lesson.disks) {stage=2;render();el('forward').focus({preventScroll:true});return;}
  el('prompt').innerHTML='아래에 옮긴 조각을 다시 세어 볼까요?<small class="retry">원 하나에서 한 조각씩 가져왔어요.</small>';
  for(const btn of el('options').children) btn.setAttribute('aria-pressed',String(btn.id==='option'+k));
}

function undo() {
  if(stage>1) stage--;
  else if(history.length) {
    stage=0;
    for(const i of history.pop()) selected.delete(i);
  }
  render();
}

function next() {
  if(stage===0) return take(lesson.pieces.map(p=>p.source));
  if(stage===1) return;
  if(stage===2 || (stage===3 && canReduce)) {stage++;render();return;}
  init(lesson.disks,lesson.people);
}

function layout() {
  const {disks:n,people:d,pieces,wholes,left,reduced}=lesson;
  const mat=el('mat'), rect=mat.getBoundingClientRect();
  const cols=rect.width<580 && n>5 ? Math.ceil(n/2) : n;
  mat.style.setProperty('--cols',String(cols));
  const source=el('disk0').getBoundingClientRect();
  const target=el('target0').getBoundingClientRect();
  const row=el('targets').getBoundingClientRect();
  const size=source.width;
  const pitch=cols>1 ? (row.width-size)/(cols-1) : size;
  const step=stage===4 ? d/reduced.denominator : 1;
  const numGroups=wholes+(left?1:0);
  for(const {source:i,group,slot} of pieces) {
    const unit=el('piece'+i);
    const place=el((selected.has(i)?'target':'disk')+i).getBoundingClientRect();
    let x=place.left-rect.left,y=place.top-rect.top,rotation=0;
    if(stage>=3) {
      x=(rect.width-size)/2+(group-(numGroups-1)/2)*pitch;
      y=target.top-rect.top+(row.height-size)/2;
      rotation=360*slot/d;
    }
    unit.className='piece'+(stage===3?' joined':stage===4?' seamless':'');
    unit.querySelector('.boundary').style.display=stage===4 && slot%step===0 ? '' : 'none';
    unit.style.width=size+'px';
    unit.style.transform='translate('+x+'px,'+y+'px) rotate('+rotation+'deg)';
  }
  // Keep the remaining unfilled portion of the last disk visible.
  const groups=el('groups');
  groups.style.width=size+'px';
  groups.style.left=((rect.width-size)/2+(numGroups-1)*pitch/2)+'px';
  groups.style.top=(target.top-rect.top+(row.height-size)/2)+'px';
  const slices=stage===4?reduced.denominator:d;
  groups.innerHTML=stage>=3 && left?svg('<circle cx="50" cy="50" r="47" class="guide"/>'+
    times(slices,i=>'<path class="guide" d="M50 50 V3" transform="rotate('+i*360/slices+' 50 50)"/>')):'';
}

function render() {
  const {disks:n,people:d,wholes:w,left:r,reduced:s}=lesson;
  const phase=[0,1,1,2,3][stage];
  for(let i=0;i<4;i++) {
    const step=el('step'+i);
    step.setAttribute('aria-current',i===phase?'step':'false');
    step.className=i<phase?'done':'';
  }
  el('back').disabled=stage===0 && !selected.size;
  el('options').hidden=stage!==1;
  for(const btn of el('options').children) btn.removeAttribute('aria-pressed');
  el('forward').hidden=stage===1;
  el('targets').style.visibility=stage>=3?'hidden':'visible';
  for(let i=0;i<n;i++) {
    const disk=el('disk'+i);
    disk.disabled=selected.has(i);
    disk.className='disk'+(disk.disabled?'':' can');
    disk.setAttribute('aria-label',(i+1)+'번째 원에서 한 조각 '+(disk.disabled?'옮김':'옮기기'));
  }
  const unit=math(frac(1,d));
  const result=mixed(w,r,d);
  let prompt,action,guide;
  if(stage===0) {
    guide='원마다 초록색 조각을 하나씩 눌러 한 사람의 몫을 모아 보세요.';
    prompt='한 조각의 크기는 '+unit+'이에요.';
    action=selected.size?'나머지 옮기기':'한 번에 옮기기';
  } else if(stage===1) {
    guide='아래에 모인 초록색 조각만 세어 보세요.';
    prompt=unit+' 조각이 몇 개 모였나요?';
  } else if(stage===2) {
    guide=n>=d?'조각을 몇 개씩 붙이면 온전한 원이 될까요?':'조각을 전부 붙이면 원 하나가 될까요?';
    prompt=unit+' 조각 '+n+'개 &nbsp;→&nbsp; '+math('<em>'+frac(n,d)+'</em>');
    action=n>=d?d+'조각씩 합치기':'조각 모아 보기';
  } else if(stage===3) {
    guide=canReduce?'같은 넓이를 더 큰 조각으로 나타낼 수 있을까요?':r===0?'빈틈없이 원이 완성됐어요.':w?'온전한 원과 남은 조각을 나누어 세어 보세요.':'한 사람이 받은 양은 1보다 작아요.';
    prompt=math(n+' ÷ '+d+' = '+(w?frac(n,d)+' = ':'')+'<em>'+result+'</em>');
    action=canReduce?'약분해 보기':'다시 해 보기';
  } else {
    const factor=d/s.denominator;
    guide='조각을 '+factor+'개씩 묶어 보세요. 초록색 넓이가 달라졌나요?';
    prompt=math(result+' = <em>'+mixed(w,s.numerator,s.denominator)+'</em>')+
      '<small>분자와 분모를 각각 '+factor+'로 나누어도 넓이는 같아요.</small>';
    action='다시 해 보기';
  }
  el('instruction').textContent=guide;
  el('prompt').innerHTML=prompt;
  el('forwardText').textContent=action||'';
  el('count').textContent=stage<2?'':stage===2?n+'조각':
    (w?'원 '+w+'개':'')+(w && r?' + ':'')+(r?(stage===4?s.numerator:r)+'조각':'');
  layout();
}

el('back').onclick=undo;
el('forward').onclick=next;
el('reset').onclick=()=>init(lesson.disks,lesson.people);
for(const p of presets) p.onclick=()=>init(...p.dataset.pair.split(',').map(Number));
el('disks').innerHTML=times(9,i=>'<option value="'+(i+1)+'">'+(i+1)+'개</option>');
el('people').innerHTML=times(5,i=>'<option value="'+(i+2)+'">'+(i+2)+'명</option>');
el('edit').onclick=()=>{
  el('disks').value=lesson.disks;
  el('people').value=lesson.people;
  el('settings').showModal();
};
el('close').onclick=()=>el('settings').close();
el('change').onsubmit=e=>{
  e.preventDefault();
  el('settings').close();
  init(Number(el('disks').value),Number(el('people').value));
};
init(5,2);
window.addEventListener('resize',layout);
if(document.fonts) document.fonts.ready.then(layout);
