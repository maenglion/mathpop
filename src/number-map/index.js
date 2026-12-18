// Classify the exact value separately from the spelling the learner entered.
// Keep comparisons in the integer domain. Floating point is only for drawing.
function gcd(a,b) {
  a=Math.abs(a);
  while (b) [a,b]=[b,a%b];
  return a;
}
function integerTraits(n) {
  const traits=[n%2===0?'짝수':'홀수'];
  if (n<=1) return traits;
  let k=2;
  while(k*k<=n && n%k!==0) k++;
  traits.push(k*k>n?'소수(素數)':'합성수');
  return traits;
}

export function fractionInfo(top,bottom) {
  if (![top,bottom].every(n=>Number.isSafeInteger(n)&&n>=1&&n<=999999))
    throw new RangeError('분자와 분모는 1부터 999999까지의 자연수로 넣어 주세요.');
  const g=gcd(top,bottom);
  return {top,bottom,kind:top<bottom?'진분수':'가분수',unit:top===1,
    whole:Math.floor(top/bottom),left:top%bottom,common:g,lowest:g===1};
}

// Record the exact start of a repetition when it fits on screen.
// Factorization still gives the correct type for arbitrarily long cycles.
export function decimalInfo(a,b) {
  if (!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||b<=0||b>1e9)
    throw new RangeError('분모는 10억 이하의 양의 정수여야 해요.');
  let den=b/gcd(a,b);
  for (const factor of [2,5]) while (den%factor===0) den/=factor;
  const type=den===1?'유한소수':'순환소수';
  const head=(a<0?'−':'')+Math.floor(Math.abs(a)/b);
  let r=Math.abs(a)%b, digits='';
  const seen=new Map();
  while(r && !seen.has(r) && digits.length<30) {
    seen.set(r,digits.length);r*=10;digits+=Math.floor(r/b);r%=b;
  }
  const start=seen.get(r);
  return {type,head,digits,repeat:start===undefined?'':digits.slice(start),
    prefix:start===undefined?digits:digits.slice(0,start),truncated:!!r&&start===undefined};
}

export function classify(value) {
  const raw=String(value).trim().replace(/[−–]/g,'-').replace(/⁄/g,'/').replace(/\s*\/\s*/g,'/');
  if(!raw || raw.length>32) throw new Error('수를 하나 입력해 주세요.');
  const sign=raw.startsWith('-')?-1:1;
  const t=raw.replace(/^[+-]/,'');
  let a,b=1,form='integer',spelling=t,fraction=null,irrational=false,point;
  let m;
  if (/^(π|pi)$/i.test(t)) {spelling='π';point=Math.PI;irrational=true;form='pi';}
  else if ((m=/^(?:√(\d{1,6})|sqrt\((\d{1,6})\))$/i.exec(t))) {
    const k=Number(m[1]||m[2]);
    a=Math.sqrt(k);point=a;irrational=!Number.isInteger(a);form='root';spelling='√'+k;
  } else if ((m=/^(\d{1,6})\/(\d{1,6})$/.exec(t))) {
    a=Number(m[1]);b=Number(m[2]);
    if(b===0) throw new Error('분모가 0이면 나눌 수 없어요. 분모를 바꿔 보세요.');
    spelling=a+'/'+b;form='fraction';
    if(sign>0 && a>0) fraction=fractionInfo(a,b);
  } else if ((m=/^(\d{1,5})\s+(\d{1,4})\/(\d{1,4})$/.exec(t))) {
    const [w,u,v]=m.slice(1).map(Number);
    if(!w || !u || u>=v) throw new Error('대분수는 자연수와 진분수를 함께 써요. 예를 들어 1 4/5처럼 써 보세요.');
    a=w*v+u;b=v;spelling=w+' '+u+'/'+v;form='mixed';
  } else if ((m=/^(\d{1,5})\.(\d{0,5})\((\d{1,5})\)$/.exec(t))) {
    const [w,pre,cycle]=m.slice(1);
    if(pre.length+cycle.length>8) throw new Error('소수점 아래는 순환마디까지 여덟 자리 이내로 써 주세요.');
    const k=10**cycle.length-1;
    b=10**pre.length*k;a=Number(w+pre)*k+Number(cycle);form='recurring';
  } else if ((m=/^(\d{0,6})\.(\d{1,8})$/.exec(t))) {
    a=Number(m[1]+m[2]);b=10**m[2].length;form='decimal';
    spelling=(m[1]||'0')+'.'+m[2];
  } else if(/^\d{1,6}$/.test(t)) a=Number(t);
  else throw new Error('정수, 분수, 소수, √ 뒤에 자연수, 또는 π를 써 주세요. 계산식은 입력할 수 없어요.');
  const label=(sign===-1?'−':'')+spelling;
  const polarity=point===0||a===0?'0':sign>0?'양수':'음수';
  if(irrational) return {label,form,polarity,point:sign*point,path:['실수','무리수'],traits:[],leaf:'무리수'};
  const g=gcd(a,b);
  a=a===0?0:sign*a/g;b/=g;
  const integer=b===1;
  const leaf=integer?(a===0?'0':a<0?'음의 정수':'양의 정수'):'정수가 아닌 유리수';
  const path=['실수','유리수'];
  if(integer) path.push('정수');
  path.push(leaf);
  return {label,form,fraction,polarity,point:a/b,path,leaf,a,b,decimal:decimalInfo(a,b),
    traits:integer?integerTraits(a):[]};
}
