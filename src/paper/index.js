// Sheet coordinates: top left [0,0], bottom right [100,100], positive y points down.
// Each convex patch carries a bit for each fold it actually crossed. Overlapping
// patches are physical layers. Never merge them just because their shadows coincide.
const EPS=1e-8, MAX_PATCHES=4096;
const sub=([x,y],[a,b])=>[x-a,y-b];
const det=([x,y],[a,b])=>x*b-y*a;
const distance=(a,b)=>Math.hypot(...sub(a,b));
function point(p){
  if(!Array.isArray(p)||p.length!==2||!p.every(v=>Number.isFinite(v)&&Math.abs(v)<1e5))
    throw new TypeError('좌표를 확인해 주세요.');
  return p;
}
export function area(poly){
  return Math.abs(poly.reduce((a,p,i)=>a+det(p,poly[(i+1)%poly.length]),0))/2;
}
export function sheetArea(sheet){
  return sheet.pieces.reduce((a,p)=>a+area(p.poly),0);
}
export function newSheet(){
  return {creases:[],pieces:[{poly:[[0,0],[100,0],[100,100],[0,100]],moves:[]}]};
}
export function signedDistance([a,b],p){
  const len=distance(point(a),point(b));
  if(len<EPS)throw new RangeError('두 점을 더 멀리 찍어 주세요.');
  return det(sub(b,a),sub(point(p),a))/len;
}
// Orthographic projection of a rotation about the crease, with optional perspective
// for intermediate frames. At t=1 this is the exact planar reflection.
export function turnPoint(line,p,t=1,view=null){
  const [a,b]=line, [dx,dy]=sub(b,a),len=Math.hypot(dx,dy);
  const d=signedDistance(line,p),shift=d*(1-Math.cos(Math.PI*t));
  const v=[p[0]+dy*shift/len,p[1]-dx*shift/len];
  if(!view||t<=0||t>=1)return v;
  const z=Math.abs(d)*Math.sin(Math.PI*t), k=view.focal/(view.focal-z);
  return v.map((c,i)=>view.center[i]+(c-view.center[i])*k);
}
function clip(poly,line,sign){
  const out=[];
  const append=p=>{if(!out.length||distance(p,out.at(-1))>EPS)out.push(p);};
  const ds=poly.map(p=>{const d=sign*signedDistance(line,p);return Math.abs(d)<EPS?0:d;});
  poly.forEach((p,i)=>{
    const j=(i+1)%poly.length,q=poly[j],a=ds[i],b=ds[j];
    if(a>=0)append(p);
    if((a<0&&b>0)||(a>0&&b<0))append(p.map((x,k)=>x+(q[k]-x)*(a/(a-b))));
  });
  if(out.length>1&&distance(out[0],out.at(-1))<=EPS)out.pop();
  return out.length>=3&&area(out)>EPS?out:[];
}
function half(line,side){
  const d=signedDistance(line,side);
  if(Math.abs(d)<EPS)throw new RangeError('선 위가 아닌 한쪽 면을 선택해 주세요.');
  return Math.sign(d);
}
export function splitSheet(sheet,line,side){
  const sign=half(line,side),stay=[],moving=[];
  let crosses=false;
  for(const piece of sheet.pieces){
    const a=clip(piece.poly,line,-sign),b=clip(piece.poly,line,sign);
    if(a.length)stay.push({...piece,poly:a});
    if(b.length)moving.push({...piece,poly:b});
    if(a.length&&b.length)crosses=true;
  }
  // A previous fold or stencil can already have split a continuous surface
  // exactly on this line. Permit refolding along shared intervals, never gaps.
  if(!crosses && stay.length && moving.length){
    const [a,b]=line,[dx,dy]=sub(b,a),n=distance(a,b);
    const onAxis=parts=>parts.flatMap(({poly})=>{
      const points=poly.filter(p=>Math.abs(signedDistance(line,p))<EPS)
        .map(([x,y])=>((x-a[0])*dx+(y-a[1])*dy)/n);
      return points.length<2?[]:[[Math.min(...points),Math.max(...points)]];
    }).sort((l,r)=>l[0]-r[0]);
    const left=onAxis(stay),right=onAxis(moving);
    for(let i=0,j=0;i<left.length&&j<right.length;){
      const [x,u]=left[i],[y,v]=right[j];
      if(Math.min(u,v)-Math.max(x,y)>EPS){crosses=true;break;}
      if(u<v)i++;else j++;
    }
  }
  return {stay,moving,crosses};
}
function checked(creases,pieces){
  if(!pieces.length)throw new RangeError('종이가 남도록 선을 조정해 주세요.');
  if(pieces.length>MAX_PATCHES)throw new RangeError('종이가 너무 복잡해졌어요. 한 단계 되돌려 주세요.');
  return {creases,pieces};
}
export function fold(sheet,line,side){
  if(sheet.creases.length>=10)throw new RangeError('한 판에서는 열 번까지 접을 수 있어요.');
  const {stay,moving,crosses}=splitSheet(sheet,line,side);
  if(!crosses)throw new RangeError('접는 선이 색종이 안쪽을 지나게 그어 주세요.');
  const fixed=stay.map(p=>({...p,moves:[...p.moves,false]}));
  const flap=moving.reverse().map(p=>({
    poly:p.poly.map(q=>turnPoint(line,q)),moves:[...p.moves,true]
  }));
  return checked([...sheet.creases,line.map(p=>[...p])],[...fixed,...flap]);
}
export function cut(sheet,line,discard){
  const {stay,moving}=splitSheet(sheet,line,discard);
  if(!moving.length)throw new RangeError('잘라 낼 부분이 없어요.');
  return checked(sheet.creases,stay);
}
// Remove a convex stencil through all layers. Disjoint outside fragments are kept
// immediately. Only the inside is sent to the next edge of the stencil.
export function punch(sheet,outline){
  if(!Array.isArray(outline)||outline.length<3||outline.length>64)
    throw new RangeError('3~64개의 꼭짓점이 필요해요.');
  const edges=outline.map((p,i)=>[point(p),outline[(i+1)%outline.length]]);
  if(outline.some((p,i)=>outline.slice(0,i).some(q=>distance(p,q)<EPS)))
    throw new RangeError('같은 꼭짓점이 두 번 들어갔어요.');
  const sign=half(edges[0],outline[2]);
  if(edges.some(e=>outline.some(p=>sign*signedDistance(e,p)<-EPS)))
    throw new RangeError('볼록한 오리기 틀을 사용해 주세요.');
  const pieces=[];
  let changed=false;
  for(const p of sheet.pieces){
    let inside=p.poly;
    const kept=[];
    for(const e of edges){
      const outside=clip(inside,e,-sign);
      if(outside.length)kept.push({...p,poly:outside});
      inside=clip(inside,e,sign);
      if(!inside.length)break;
    }
    if(inside.length){changed=true;pieces.push(...kept);}
    else pieces.push(p);
    if(pieces.length>MAX_PATCHES)throw new RangeError('더 단순한 오리기 틀을 사용해 주세요.');
  }
  if(!changed)throw new RangeError('오리기 틀을 색종이 위로 옮겨 주세요.');
  return checked(sheet.creases,pieces);
}

export function stencil(kind,[x,y],radius){
  point([x,y]);
  if(!Number.isFinite(radius)||radius<=EPS||radius>100)throw new RangeError('크기를 확인해 주세요.');
  if(kind==='square')return [[x-radius,y-radius],[x+radius,y-radius],[x+radius,y+radius],[x-radius,y+radius]];
  const n={diamond:4,circle:32,triangle:3}[kind];
  if(!Number.isInteger(n))throw new RangeError('지원하지 않는 모양입니다.');
  return Array.from({length:n},(_,i)=>[x+radius*Math.sin(2*Math.PI*i/n),y-radius*Math.cos(2*Math.PI*i/n)]);
}

// Display only. To recover stack order, open in reverse chronological order:
// the top layers move first; once past vertical, show their reverse faces.
export function openingFrame(sheet,t,view=null){
  if(!Number.isFinite(t)||t<0||t>1)throw new RangeError('펼침 진행률을 확인해 주세요.');
  if(!sheet.creases.length||t===0)return sheet;
  const line=sheet.creases.at(-1);
  const fixed=[],flap=[];
  for(const p of sheet.pieces){
    const moves=t>=0.5?p.moves.slice(0,-1):p.moves;
    if(p.moves.at(-1))flap.push({moves,poly:p.poly.map(v=>turnPoint(line,v,t,view))});
    else fixed.push({moves,poly:p.poly});
  }
  if(t>=0.5)flap.reverse();
  return {creases:t===1?sheet.creases.slice(0,-1):sheet.creases,pieces:[...fixed,...flap]};
}
export function unfold(sheet,count=sheet.creases.length){
  if(!Number.isInteger(count)||count<0||count>sheet.creases.length)throw new RangeError('펼칠 횟수를 확인해 주세요.');
  for(let i=0;i<count;i++)sheet=openingFrame(sheet,1);
  return sheet;
}

export function applyPaperStep(sheet,step){
  switch(step?.type){
    case 'fold':return fold(sheet,step.line,step.side);
    case 'cut':return cut(sheet,step.line,step.side);
    case 'punch':return punch(sheet,step.outline);
    case 'open':return unfold(sheet,step.count);
    default:throw new RangeError('지원하지 않는 색종이 동작입니다.');
  }
}
export function replayPaper(steps){
  if(!Array.isArray(steps)||steps.length>100)throw new RangeError('한 판은 최대 100단계입니다.');
  return steps.reduce(applyPaperStep,newSheet());
}
