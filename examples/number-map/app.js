import {classify, fractionInfo} from '../../src/number-map/index.js';
import {terms, quiz} from './terms.js';
const $=id=>document.getElementById(id);
const all=s=>Array.from(document.querySelectorAll(s));
const fraction=(a,b)=>'<span class="frac" role="math" aria-label="'+b+'분의 '+a+'"><span>'+a+'</span><span>'+b+'</span></span>';
const pretty=str=>String(str).replace(/-/g,'−').replace(/(\d+)\/(\d+)/g,(_,a,b)=>fraction(a,b));
const btn=(name,label=name)=>'<button class="setBadge" data-term="'+name+'">'+label+'</button>';
const signNum=n=>String(n).replace('-','−');
const indices=Object.fromEntries(terms.map(t=>[t.name,t]));
const presets=['-3','0','3','5/5','9/5','9/35','0.75','1/3','√2','π'];
function positions(r){
  const v=r.point, origin=Math.round(v);
  const big=Math.abs(origin)>9999;
  const count=big?1:2;
  const delta=big?96:59;
  let ticks='';
  for(let i=-count;i<=count;i++){
    const x=149+i*delta;
    ticks+='<path d="M'+x+' 29v10" stroke="#779297"/><text x="'+x+'" y="59">'+signNum(origin+i)+'</text>';
  }
  const x=149+(v-origin)*delta;
  return '<svg class="numLine" role="img" aria-label="수직선에 표시한 '+r.label+'" viewBox="0 0 298 65">'+
    '<path d="M6 34H292 M286 30l6 4-6 4 M12 30l-6 4 6 4" fill="none" stroke="#779297" stroke-width="1.4"/>'+
    '<g text-anchor="middle" fill="#49606a" font-family="system-ui" font-size="'+(big?12:14)+'">'+ticks+'</g>'+
    '<path d="M'+x+' 11V32" stroke="#068268" stroke-width="2" stroke-dasharray="3 3"/><circle cx="'+x+'" cy="34" r="10" fill="#06977725"/>'+
    '<circle cx="'+x+'" cy="34" r="6" stroke="white" stroke-width="2" fill="#008668"/><circle cx="'+x+'" cy="9" r="4" fill="#008668"/></svg>';
}

function decimalText(d){
  const tail=Array.from(d.repeat,(n,i)=>i===0||i===d.repeat.length-1?'<span class="repeat">'+n+'</span>':n).join('');
  return d.head+(d.digits?'.'+d.prefix+tail+(d.truncated?'…':''):'');
}
function explanation(r) {
  const f=r.fraction;
  if(f) {
    if(f.top===f.bottom) return '분자와 분모가 같아서 가분수예요. 값은 1이므로 자연수이기도 해요.';
    if(r.b===1)return '분자가 분모보다 큰 가분수예요. 나누어떨어져서 그 값은 자연수예요.';
    return (f.top<f.bottom?'분자가 분모보다 작아서 진분수예요.':'분자가 분모보다 커서 가분수예요.')+' 나눗셈의 몫은 정수가 아니지만 분수로 쓸 수 있어요.';
  }
  if(r.form==='pi' && r.point<0)return '원주율에 음의 부호를 붙여도 순환하지 않는 무한소수예요. 0의 왼쪽에 놓여요.';
  if(r.form==='pi')return 'π는 3.14에 가깝지만 같지는 않아요. 소수점 아래 숫자가 끝없이 이어지고 순환하지 않아요.';
  if(r.form==='root')return r.b===1?'어떤 정수를 제곱하면 근호 안의 수가 돼요. 이 식의 값도 정수예요.':'근호 안의 자연수가 완전제곱수가 아니므로 그 제곱근은 무리수예요.';
  if(r.a===0) return '0은 양수도 음수도 아니에요. 정수이고 0/1로 쓸 수 있으므로 유리수예요. 학교 수학에서는 자연수에 넣지 않아요.';
  if(r.form==='recurring')return '괄호 안 숫자가 끝없이 반복돼요. 분수로 쓸 수 있는 유리수예요.';
  if(r.form==='mixed')return r.a<0?'대분수 앞에 음의 부호를 붙인 수예요. 음의 유리수에 속해요.':'자연수와 진분수를 더한 대분수예요. 같은 양을 하나의 가분수로 바꿀 수 있어요.';
  if(r.form==='decimal')return '소수점 아래 숫자가 끝나요. 분모를 10, 100, 1000 등으로 두면 분수로 바꿀 수 있어요.';
  if(r.b!==1)return '분자와 분모가 정수이고 분모는 0이 아니에요. 나누어떨어지지 않아 정수가 아닌 유리수예요.';
  if(r.a<0)return '0보다 작은 정수예요. 분모를 1로 써서 유리수로도 나타낼 수 있어요.';
  return '1부터 하나씩 세는 수예요. 양의 정수는 자연수와 같고, 모든 정수는 유리수예요.';
}

function selectNumber(input) {
  const r=classify(input);
  const selected=presets.find(s=>classify(s).label===r.label);
  for(const b of all('#samples button'))b.setAttribute('aria-pressed',String(selected?b.dataset.num===selected:b.id==='custom'));
  for(const box of all('[data-set]'))box.classList.toggle('on',r.path.includes(box.dataset.set));
  const tagNames=[...r.path].reverse();
  if(r.leaf==='양의 정수')tagNames.unshift('자연수');
  if(r.polarity!=='0')tagNames.push(r.polarity);
  const traits=[...r.traits];
  if(r.fraction){
    traits.unshift(r.fraction.kind);
    if(r.fraction.unit)traits.push('단위분수');
    if(r.fraction.lowest)traits.push('기약분수');
  }
  if(r.form==='mixed'&&r.a>0)traits.unshift('대분수');
  if(r.form==='recurring')traits.push('순환소수');
  else if(r.b && (r.b!==1 || r.form==='decimal'))traits.push(r.decimal.type);
  let eq='';
  if(!r.b) eq=' ≈ '+signNum(r.point.toFixed(5));
  else if(r.b===1 && r.form!=='integer')eq=' = '+signNum(r.a);
  else if(r.form==='fraction' && r.decimal.repeat.length<6 && r.decimal.digits.length<10 && !r.decimal.truncated)
    eq=' = '+decimalText(r.decimal);
  else if(['decimal','recurring','mixed'].includes(r.form))eq=' = '+pretty(r.a+'/'+r.b);
  const main=r.fraction?.kind || (r.form==='pi'?'원주율':r.form==='mixed'?'대분수':r.form==='decimal'?'소수(小數)':r.form==='recurring'?'순환소수':r.form==='root'?'제곱근':r.leaf);
  const t=indices[main];
  const number=pretty(r.label)+(eq?'<em>'+eq+'</em>':'');
  $('inspect').innerHTML='<div class="chosen"><div class="eyebrow">선택한 수</div><div class="num '+(r.label.length+eq.replace(/<[^>]+>/g,'').length>12?'long':'')+'">'+number+'</div>'+positions(r)+'</div>'+
   '<div><h3>'+(r.leaf==='양의 정수'?'자연수이자 양의 정수':r.leaf==='0'?'0도 정수예요':r.leaf)+'</h3>'+
   '<div class="tags">'+tagNames.map(n=>btn(n)).join('')+'</div><p>'+explanation(r)+'</p>'+
   (traits.length?'<div class="tags traits">'+traits.map(n=>btn(n)).join('')+'</div>':'')+
   '<div class="rowline"><button data-term="'+main+'">'+main+' 살펴보기</button>'+shortGrades(t)+'</div></div>';
}
function shortGrades(t){
  return '<span class="school '+(t.focus[0]==='초'?'e':'m')+'">핵심 '+t.focus+'</span>';
}
$('samples').innerHTML=presets.map(n=>'<button data-num="'+n+'">'+pretty(n)+'</button>').join('')+
  '<button class="edit" id="custom"><svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="m4 15 12-12 5 5-12 12-6 1zM13 6l5 5"/></svg>직접 입력</button>';
selectNumber('5/5');

let topValue=9,baseValue=5;
const examples=['1/5','5/9','5/5','9/5','9/35','6/8'];
$('fractionChoices').innerHTML=examples.map(n=>'<button data-example="'+n+'">'+pretty(n)+'</button>').join('');
function showFraction(a,b){
  const f=fractionInfo(a,b),d=classify(a+'/'+b).decimal;
  topValue=a;baseValue=b;
  $('numerator').textContent=a;$('denominator').textContent=b;
  for(const button of all('[data-example]'))button.setAttribute('aria-pressed',String(button.dataset.example===a+'/'+b));
  for(const button of all('[data-step]')){
    const [part,v]=button.dataset.step.split(',');
    const to=(part==='a'?a:b)+Number(v);
    button.disabled=to<1||to>36;
  }
  const bar=n=>'<div class="strip">'+Array.from({length:b},(_,i)=>'<span class="'+(i<n?'filled':'')+'"></span>').join('')+'</div>';
  const shown=f.whole;
  $('strips').innerHTML=bar(b).repeat(shown)+(f.left?bar(f.left):'');
  $('strips').style.gridTemplateColumns='repeat('+Math.max(1,Math.ceil((f.whole+(f.left?1:0))/5))+',minmax(0,1fr))';
  $('stripLabel').textContent='막대 한 개가 1이에요. '+b+'등분한 조각 '+a+'개를 색칠해요.';
  const tags=[f.kind];
  if(f.unit)tags.push('단위분수');
  if(f.lowest)tags.push('기약분수');
  if(f.left)tags.push(d.type);
  const mixed=f.whole?String(f.whole)+(f.left?' '+fraction(f.left,b):''):'';
  const reduced=f.lowest||!f.left?'':fraction(a/f.common,b/f.common);
  const values=[fraction(a,b),mixed,reduced,f.left?'<span class="decimalValue">'+decimalText(d)+'</span>':''].filter(Boolean);
  const more=f.whole&&f.left?'온전한 '+f.whole+'개와 남은 '+f.left+'조각으로 대분수를 만들어요. ':!f.left?'나누어떨어져서 자연수로 쓸 수 있어요. ':'';
  $('fractionResult').innerHTML='<div class="tags">'+tags.map(n=>btn(n)).join('')+'</div>'+
   '<div class="formula">'+values.join('<span>=</span>')+'</div><p>'+a+(a<b?' < ':a>b?' > ':' = ')+b+'이므로 '+f.kind+'예요. '+more+
   (f.lowest?'': '분자와 분모를 '+f.common+'로 나누어 약분할 수 있어요. ')+
   (d.repeat?(d.repeat.length===1?'점이 찍힌 숫자가 반복돼요.':'두 점으로 표시한 '+d.repeat+' 부분이 반복돼요.'):d.truncated?'소수 부분은 앞 30자리만 적었어요.':'')+
   '</p><button class="textBtn" data-see="'+a+'/'+b+'">이 분수를 수의 지도에서 보기</button>';
}
showFraction(9,5);
$('invalid').innerHTML=fraction(9,5)+' ÷ 7 = '+fraction(9,35);
$('valid').innerHTML=fraction(8,9)+' ÷ 5 = '+fraction(8,45);

const gradeList=['전체','초1','초2','초3','초4','초5','초6','중1','중2','중3'];
let grade='전체';
function stages(str,level){
  if(!str)return '<span class="missing">—</span>';
  return '<span class="milestones">'+str.split('|').map(s=>{
    const g=level+s.charAt(0);
    return '<span class="milestone"><span class="school '+(level==='초'?'e':'m')+(grade===g?' highlight':'')+'">'+g+'</span><span>'+s.slice(2)+'</span></span>';
  }).join('')+'</span>';
}
function hitsGrade(t,g){
  if(g==='전체')return true;
  return (g[0]==='초'?t.elementary:t.middle).split('|').some(s=>s.charAt(0)===g[1]);
}
const norm=v=>v.toLowerCase().replace(/[−–]/g,'-').replace(/\s/g,'');
function listTerms(){
  const q=norm($('search').value);
  const items=terms.filter(t=>hitsGrade(t,grade)&&[t.name,t.en,t.example,t.sample].some(x=>norm(x).includes(q)));
  if(grade!=='전체')items.sort((a,b)=>Number(b.focus===grade)-Number(a.focus===grade));
  $('total').textContent=items.length+'개';
  for(const b of all('[data-grade]'))b.setAttribute('aria-pressed',String(grade===b.dataset.grade));
  $('table').innerHTML=items.map(t=>'<button class="entry" data-term="'+t.name+'"><span><b>'+t.name+' '+shortGrades(t)+'</b><span class="ex">'+t.example+'</span></span>'+
   stages(t.elementary,'초')+stages(t.middle,'중')+'</button>').join('')||
   '<div class="empty"><p>조건에 맞는 개념이 없어요.</p><button data-reset="1" class="textBtn">전체 개념 보기</button></div>';
}
$('filter').innerHTML=gradeList.map(s=>'<button data-grade="'+s+'">'+s+'</button>').join('');
$('search').oninput=listTerms;
listTerms();
const references=[
 ['교육부 교육과정 고시 · 별책 8','https://www.moe.go.kr/boardCnts/viewRenew.do?boardID=141&boardSeq=93458&lev=0&m=040401&opType=N&s=moe'],
 ['미래엔 초등 수학 용어 카드','https://e.m-teacher.co.kr/pages/ele/board/specializeddata/mathTermCard.mrn'],
 ['EBS 초등 · 약분과 통분','https://primary.ebs.co.kr/course/view?courseId=100007152&left=grade'],
 ['미래엔 중학교 수학 1','https://download.m-teacher.co.kr/mid/mat/core/1/resource/include/main/index.html'],
 ['EBS 중2 · 유리수와 순환소수','https://livedown2.ebs.co.kr/ebsvod/elmt/live/뉴런수학2_1주차.pdf#page=14'],
 ['EBSMath 중등 수업 자료','https://www.ebsmath.co.kr/tchSpace/tchPlanData']
];
$('refs').innerHTML=references.map(([title,url])=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+title+'</a>').join('');

const dialog=$('modal');
function popup(title,html){
  $('modalTitle').textContent=title;
  $('body').innerHTML=html;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function termView(name){
  const t=indices[name];
  popup(t.name,'<p>'+t.en+' &nbsp; '+shortGrades(t)+'</p><div class="termEx">'+t.example+'</div><p>'+t.definition+'</p>'+
    stages(t.elementary,'초')+stages(t.middle,'중')+'<button class="primary" data-see="'+t.sample+'">예시를 수의 지도에서 보기</button>');
}
function editor(){
  popup('직접 입력','<p>분수는 9/5, 대분수는 1 4/5, 순환소수는 0.(3)처럼 적어요. 괄호 안 숫자가 반복돼요.</p>'+
    '<form id="numberForm"><input class="entryField" id="input" aria-label="분류할 수" placeholder="정수, 분수, 소수, √2, π" maxlength="32" autocomplete="off" required>'+
    '<p class="msg" id="error" role="alert"></p><div class="quick">'+['-1/2','1 4/5','0.(3)','√9','√5'].map(v=>'<button type="button" data-fill="'+v+'">'+v+'</button>').join('')+
    '</div><button class="primary">분류하기</button></form>');
  $('input').focus();
  $('numberForm').onsubmit=e=>{
    e.preventDefault();
    try{selectNumber($('input').value);dialog.close();$('map').scrollIntoView();}
    catch(err){$('error').textContent=err.message;}
  };
}
let question=0,score=0,locked=false;
function showQuiz(){
  locked=false;
  if(question===quiz.length){
    popup('확인 문제 결과','<div class="termEx">'+quiz.length+'문제 중 '+score+'문제를 맞혔어요.</div><button class="primary" data-restart="1">다시 풀기</button>');return;
  }
  const [level,q,options]=quiz[question];
  popup('확인 문제  '+(question+1)+' / '+quiz.length,'<span class="school '+(level.startsWith('초')?'e':'m')+'">'+level+'</span><h3>'+pretty(q)+'</h3>'+
   options.map((o,i)=>'<button class="choice" data-answer="'+i+'">'+pretty(o)+'</button>').join('')+'<div id="feedback" aria-live="polite"></div>');
}
function markAnswer(b){
  if(locked)return;
  locked=true;
  const correct=quiz[question][3],ok=Number(b.dataset.answer)===correct;
  if(ok)score++;
  for(const x of all('[data-answer]')){
    x.disabled=true;
    if(Number(x.dataset.answer)===correct)x.classList.add('right');
    else if(x===b)x.classList.add('wrong');
  }
  $('feedback').innerHTML='<p><b>'+(ok?'맞았어요!':'정답은 '+quiz[question][2][correct]+'입니다.')+'</b> '+quiz[question][4]+'</p><button class="primary" data-next="1">'+(question===quiz.length-1?'결과 보기':'다음 문제')+'</button>';
  $('feedback').querySelector('button').focus();
}
document.addEventListener('click',event=>{
  const b=event.target.closest('button');
  if(!b)return;
  const d=b.dataset;
  if(d.num)selectNumber(d.num);
  else if(d.term)termView(d.term);
  else if(d.see){dialog.close();selectNumber(d.see);$('map').scrollIntoView();}
  else if(d.example)showFraction(...d.example.split('/').map(Number));
  else if(d.step){
    const [part,v]=d.step.split(',');
    showFraction(topValue+(part==='a'?Number(v):0),baseValue+(part==='b'?Number(v):0));
  }
  else if(d.grade){grade=d.grade;listTerms();}
  else if(d.reset){grade='전체';$('search').value='';listTerms();}
  else if(d.fill){$('input').value=d.fill;$('input').focus();}
  else if(b.id==='custom')editor();
  else if(b.id==='dismiss')dialog.close();
  else if(b.id==='startQuiz'||d.restart){question=0;score=0;showQuiz();}
  else if(d.answer!==undefined)markAnswer(b);
  else if(d.next){question++;showQuiz();}
});
function highlight(){
  const active=['guide','forms','map'].find(id=>$(id).getBoundingClientRect().top<=140)||'map';
  for(const a of all('nav a'))a.classList.toggle('active',a.hash==='#'+active);
}
window.addEventListener('scroll',highlight,{passive:true});
highlight();
