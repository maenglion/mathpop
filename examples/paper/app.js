import * as paper from '../../src/paper/index.js';

const $=id=>document.getElementById(id);
const board=$('board'), palette=[
  ['보라','#7660df','#cabdff'],['민트','#12ad98','#a4edcf'],['분홍','#e35e88','#ffc1d5'],
  ['파랑','#387be2','#a2d4ff'],['주황','#f07849','#ffd590']
];
const modes={fold:'접기',cut:'자르기',punch:'오리기',open:'펼치기'};
let sheet=paper.newSheet(), undo=[], redo=[], log=[], mode='fold', shape='diamond', ink=0;
let line,side,center,lastBox,gesture,pending,busy=false,plain=false;
const fmt=p=>p.map(x=>Number(x.toFixed(6))).join(',');
const polygon=(p,fill,more='')=>'<polygon points="'+p.map(fmt).join(' ')+'" fill="'+fill+'" '+more+'/>';
function message(text,warn=false){
  $('message').textContent=text;
  $('message').className=warn?'warn':'';
}
function bounds(s){
  const pts=s.pieces.flatMap(p=>p.poly);
  const low=[Infinity,Infinity],high=[-Infinity,-Infinity];
  for(const v of pts)for(let i=0;i<2;i++){
    low[i]=Math.min(low[i],v[i]);high[i]=Math.max(high[i],v[i]);
  }
  const mid=low.map((v,i)=>(high[i]+v)/2);
  const span=Math.max(high[0]-low[0],high[1]-low[1],.5);
  return {low,high,mid,span};
}
function box(b,pad=1.22){
  const w=b.span*pad;
  return [b.mid[0]-w/2,b.mid[1]-w/2,w,w];
}
function setBox(v){lastBox=v;board.setAttribute('viewBox',v.join(' '));}
function opposite(p){
  const m=paper.signedDistance(line,p);
  if(Math.abs(m)<1e-6)return;
  side=paper.turnPoint(line,p);
}
function chooseSmallSide(){
  const [a,b]=line;
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  side=[a[0]-(b[1]-a[1])/len,a[1]+(b[0]-a[0])/len];
  const {moving,stay}=paper.splitSheet(sheet,line,side);
  if(paper.sheetArea({pieces:moving})>paper.sheetArea({pieces:stay})+1e-7)opposite(side);
}
function preset(kind){
  const {low:[x,y],high:[r,b],mid:[u,v]}=bounds(sheet);
  line={v:[[u,y],[u,b]],h:[[x,v],[r,v]],d:[[x,y],[r,b]],a:[[x,b],[r,y]],
    corner:[[(x+u)/2,y],[x,(y+v)/2]]}[kind];
  chooseSmallSide();pending=null;plain=false;
}
function resetGuide(){
  center=bounds(sheet).mid;
  preset(mode==='cut'?'corner':sheet.creases.length%2?'h':'v');
}
function faces(s,unit){
  return s.pieces.map(p=>{
    const c=palette[ink][1+Number(p.moves.filter(Boolean).length%2===1)];
    return polygon(p.poly,c,'stroke="'+c+'" stroke-width="'+unit*.0014+'" stroke-linejoin="round"');
  }).join('');
}
const outline=()=>paper.stencil(shape,center,bounds(sheet).span*Number($('radius').value)/100);
function drawGuide(){
  const w=lastBox[2],k=w/120;
  $('hatch').setAttribute('patternTransform','rotate(40) scale('+k+')');
  if(plain||busy){$('overlay').innerHTML='';return;}
  const handle=([x,y],fill='#fff')=>'<circle cx="'+x+'" cy="'+y+'" r="'+k*1.95+'" fill="'+fill+'" stroke="#133c45" stroke-width="'+k*.62+'"/>';
  if(mode==='punch'){
    $('overlay').innerHTML=polygon(outline(),'url(#hatch)','stroke="#18353d" stroke-width="'+k*.65+'" stroke-dasharray="'+k*2+' '+k+'"' )+handle(center);
    return;
  }
  const {moving}=paper.splitSheet(sheet,line,side);
  const [[a,b],[x,y]]=line;
  const l=Math.hypot(x-a,y-b);
  const unit=[(x-a)/l,(y-b)/l];
  const p=[a-w*2*unit[0],b-w*2*unit[1]], q=[x+w*2*unit[0],y+w*2*unit[1]];
  const path='M'+fmt(p)+'L'+fmt(q);
  const dash='stroke-dasharray="'+3*k+' '+1.7*k+'"';
  const selected=moving.map(v=>polygon(v.poly,'#fff')).join('');
  $('overlay').innerHTML='<defs><clipPath id="flap">'+selected+'</clipPath></defs>'+
    '<rect x="'+lastBox[0]+'" y="'+lastBox[1]+'" width="'+w+'" height="'+w+'" clip-path="url(#flap)" fill="url(#hatch)"/>'+
    '<path d="'+path+'" stroke="white" stroke-width="'+k*1.12+'" opacity=".75"/>'+
    '<path d="'+path+'" stroke="'+(mode==='fold'?'#18353d':'#b92b37')+'" stroke-width="'+k*.63+'" '+(mode==='fold'?dash:'')+'/>'+
    handle(line[0])+handle(line[1])+(pending?handle(pending,'#ffc449'):'');
}
function draw(){
  const b=bounds(sheet);setBox(box(b));$('paper').innerHTML=faces(sheet,b.span);
  document.querySelectorAll('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.mode===mode)));
  document.querySelectorAll('[data-shape]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.shape===shape)));
  document.querySelectorAll('[data-ink]').forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset.ink)===ink)));
  $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
  $('once').disabled=$('open').disabled=!sheet.creases.length;
  $('lines').hidden=mode==='punch';$('shapes').hidden=mode!=='punch';
  $('autoRow').hidden=mode==='fold';
  $('counter').textContent='접은 횟수 '+sheet.creases.length;
  $('lineTitle').textContent=mode==='fold'?'접는 선':'자르는 선';
  $('lead').textContent=mode==='fold'?'종이에 선을 긋고, 빗금 친 쪽을 접어 보세요.':mode==='cut'?
    '가위가 지나갈 선을 그어 보세요. 빗금 친 쪽이 잘려 나가요.':'종이를 눌러 원하는 위치에 모양을 오려 보세요.';
  $('apply').textContent=plain?'다음 동작 준비':mode==='fold'?'빗금 쪽 접기':mode==='cut'?
    ($('auto').checked&&sheet.creases.length?'잘라서 펼치기':'빗금 쪽 자르기'):
    ($('auto').checked&&sheet.creases.length?'오려서 펼치기':'모양 오리기');
  $('log').innerHTML='<li>시작</li>'+log.map((v,i)=>'<li>'+(i+1)+'. '+modes[v.type]+'</li>').join('');
  drawGuide();
}
function promptTool(){
  message(mode==='punch'?'종이 위에서 오릴 위치를 누르거나 끌어 보세요.':'선을 그어 보세요. 동그란 손잡이를 끌면 기울기가 바뀌어요.');
}
function selectMode(next){
  if(busy)return;
  mode=next;resetGuide();draw();promptTool();
}
function pointer(e){
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse());
  const {low,span}=bounds(sheet);
  return [p.x,p.y].map((c,i)=>$('snap').checked?low[i]+Math.round((c-low[i])*20/span)*span/20:c);
}
board.addEventListener('pointerdown',e=>{
  if(busy||gesture||e.button!==0)return;
  e.preventDefault();board.setPointerCapture(e.pointerId);
  const p=pointer(e);
  const index=plain||pending?-1:line.findIndex(([x,y])=>Math.hypot(x-p[0],y-p[1])<lastBox[2]*.045);
  plain=false;
  gesture={id:e.pointerId,start:p,index,dragged:false,old:line,oldSide:side};
  if(mode==='punch'){center=p;draw();}
});
function dragTo(e){
  if(!gesture||gesture.id!==e.pointerId)return;
  const p=pointer(e);
  if(mode==='punch'){center=p;drawGuide();return;}
  const {index,start,old}=gesture;
  if(Math.hypot(p[0]-start[0],p[1]-start[1])<lastBox[2]*.014&&!gesture.dragged)return;
  const [a,b]=index===0?[p,old[1]]:index===1?[old[0],p]:[start,p];
  if(Math.hypot(a[0]-b[0],a[1]-b[1])<lastBox[2]*.015)return;
  gesture.dragged=true;pending=null;
  line=[a,b];chooseSmallSide();drawGuide();
}
board.addEventListener('pointermove',dragTo);
board.addEventListener('pointerup',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  dragTo(e);
  const {dragged,start}=gesture;gesture=null;
  if(mode!=='punch'&&!dragged){
    if(!pending){pending=start;draw();message('한 점을 더 누르면 두 점을 잇는 선이 생겨요.');return;}
    if(Math.hypot(start[0]-pending[0],start[1]-pending[1])<lastBox[2]*.015){
      pending=null;draw();message('두 점을 더 멀리 찍어 주세요.',true);return;
    }
    line=[pending,start];pending=null;chooseSmallSide();
  }
  draw();message(mode==='fold'?'빗금 쪽을 접을게요. 반대쪽으로 바꿔도 돼요.':'빗금 친 부분이 모든 겹에서 잘려 나가요.');
});
board.addEventListener('pointercancel',()=>{if(gesture){line=gesture.old;side=gesture.oldSide;gesture=null;pending=null;draw();}});
function snapshot(){return {sheet,log,mode,plain};}
function restore(s){
  ({sheet,log,mode}=s);resetGuide();plain=s.plain;draw();promptTool();
}
function change(from,to){
  if(busy||!from.length)return;
  to.push(snapshot());restore(from.pop());
}
function animate(folded,opened,reverse){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return Promise.resolve();
  const fb=bounds(folded),ob=bounds(opened), start=performance.now();
  const a=box(fb),b=box(ob);
  const axis=folded.creases.at(-1);
  let depth=ob.span;
  for(const p of folded.pieces)for(const v of p.poly)depth=Math.max(depth,Math.abs(paper.signedDistance(axis,v)));
  const view={center:ob.mid,focal:depth*6};
  $('overlay').innerHTML='';
  return new Promise(resolve=>{
    function frame(now){
      const t=Math.max(0,Math.min(1,(now-start)/480));
      const k=(1-Math.cos(t*Math.PI))/2, f=reverse?1-k:k;
      const s=paper.openingFrame(folded,f,view);
      const v=a.map((n,i)=>n+(b[i]-n)*f);
      // Reserve enough room for the moving flap instead of clipping it at the midpoint.
      const mid=bounds(s);
      const center=[v[0]+v[2]/2,v[1]+v[2]/2];
      const span=Math.max(v[2],...mid.high.map((h,i)=>Math.max(h-center[i],center[i]-mid.low[i])*2.06));
      setBox([center[0]-span/2,center[1]-span/2,span,span]);
      $('paper').innerHTML=faces(s,span);
      if(t<1)requestAnimationFrame(frame);else resolve();
    }
    requestAnimationFrame(frame);
  });
}
async function doSteps(steps){
  if(busy||gesture)return;
  if(log.length+steps.length>100){message('한 판에서 100단계까지 할 수 있어요.',true);return;}
  const prior=snapshot();busy=true;board.classList.add('busy');$('overlay').innerHTML='';
  document.querySelector('aside').inert=true;
  let finished=false;
  try{
    for(const step of steps){
      if(step.type==='open'){
        for(let i=0;i<step.count;i++){
          const next=paper.unfold(sheet,1);await animate(sheet,next,false);sheet=next;
        }
      }else{
        const next=paper.applyPaperStep(sheet,step);
        if(step.type==='fold')await animate(next,sheet,true);
        sheet=next;
      }
      log=[...log,step];
    }
    undo.push(prior);redo=[];finished=true;
  }catch(error){
    sheet=prior.sheet;log=prior.log;message(error.message,true);
  }finally{
    busy=false;document.querySelector('aside').inert=false;board.classList.remove('busy');
    if(finished){
      resetGuide();plain=true;
      const last=steps.at(-1).type;
      message(last==='fold'?'접었어요. 다시 선을 긋거나 자르기를 골라 보세요.':last==='open'?
        (sheet.creases.length?'한 번 펼쳤어요.':'다 펼쳤어요. 잘린 자리를 비교해 보세요.'):'오렸어요. 남은 색종이를 살펴보세요.');
    }
    draw();
  }
}
$('apply').onclick=()=>{
  if(busy)return;
  if(plain){selectMode(mode);return;}
  if(pending){message('두 번째 점을 눌러 선을 완성해 주세요.',true);return;}
  const step=mode==='punch'?{type:mode,outline:outline()}:{type:mode,line,side};
  const steps=[step];
  if(mode!=='fold'&&$('auto').checked&&sheet.creases.length)steps.push({type:'open',count:sheet.creases.length});
  doSteps(steps);
};
$('once').onclick=()=>doSteps([{type:'open',count:1}]);
$('open').onclick=()=>doSteps([{type:'open',count:sheet.creases.length}]);
$('undo').onclick=()=>change(undo,redo);
$('redo').onclick=()=>change(redo,undo);
$('reset').onclick=()=>{if(!busy){undo.push(snapshot());redo=[];sheet=paper.newSheet();log=[];selectMode('fold');}};
$('flip').onclick=()=>{pending=null;plain=false;opposite(side);draw();message('빗금 친 쪽이 바뀌었어요.');};
$('auto').onchange=draw;
$('radius').oninput=()=>{plain=false;draw();};
document.querySelectorAll('[data-location]').forEach(b=>b.onclick=()=>{
  if(busy)return;
  undo.push(snapshot());redo=[];
  log=[{type:'fold',line:[[50,0],[50,100]],side:[90,50]},{type:'fold',line:[[0,50],[50,50]],side:[25,80]}];
  sheet=paper.replayPaper(log);shape='diamond';$('auto').checked=true;$('radius').value='15';
  selectMode('punch');
  center={center:[25,25],edge:[50,25],corner:[50,50]}[b.dataset.location];
  draw();message('두 번 접었어요. 한 번 오리면 펼쳤을 때 몇 곳이 뚫릴까요?');
});
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>selectMode(b.dataset.mode));
document.querySelectorAll('[data-line]').forEach(b=>b.onclick=()=>{preset(b.dataset.line);draw();promptTool();});
document.querySelectorAll('[data-shape]').forEach(b=>b.onclick=()=>{shape=b.dataset.shape;plain=false;draw();});
palette.forEach(([name,c],i)=>{
  const b=document.createElement('button');b.dataset.ink=i;b.style.setProperty('--swatch',c);b.setAttribute('aria-label',name);
  b.onclick=()=>{ink=i;draw();};$('colors').append(b);
});
function download(text,type,name){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type}));
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
$('record').onclick=()=>{
  if(!busy)download(JSON.stringify({version:1,activity:'paper',steps:log},null,2),'application/json','MathPop-paper.json');
};
$('save').onclick=()=>{
  if(busy)return;
  const b=bounds(sheet),s='<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="'+box(b,1.02).join(' ')+'">'+faces(sheet,b.span)+'</svg>';
  download(s,'image/svg+xml','MathPop-paper.svg');
};
selectMode('fold');
