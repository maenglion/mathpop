const columns={kind:'구분',name:'학생 이름',school:'학교',grade:'학년',days:'수업 요일',startDate:'수강 시작일',endDate:'수강 종료일',course:'현재 과정',book:'교재',difficulty:'기존 지도 방법',homework:'숙제 및 자습',traits:'학습 특성',memo:'추가 인계사항',score:'학교 성적',needs:'보호자 대응 팁',personality:'학생별 성향',contact:'보호자',time:'연락 시간',logs:'발송 기록'}
const keys=Object.keys(columns)
function quote(v=''){
 if(typeof v!=='string')throw Error('invalid value')
 if(/^(?:['\t\r\n]|\s*[=+@-])/.test(v))v="'"+v
 return '"'+v.replaceAll('"','""')+'"'
}
export function encode(data){
 const lines=[Object.values(columns).map(quote).join(',')]
 for(const group of ['rows','pending']){
  for(const row of data[group]){
   if(!row.name?.trim())throw Error('missing name')
   lines.push(keys.map(k=>quote(k==='kind'?(group==='rows'?'학생':'확인 필요'):row[k])).join(','))
  }
 }
 return '\uFEFF'+lines.join('\r\n')+'\r\n'
}
export function decode(text){
 const data={rows:[],pending:[]}
 const lines=[]
 let row=[],field='',quoted=false,end=false
 text=text.replace(/^\uFEFF/,'')+'\n'
 for(let i=0;i<text.length;i++){
  const c=text[i]
  if(quoted){
   if(c!=='"')field+=c
   else if(text[i+1]==='"'){field+=c;i++}
   else{quoted=false;end=true}
  }else if(c===','||c==='\n'||c==='\r'){
   row.push(field);field='';end=false
   if(c!==','){
    if(row.length>1||row[0])lines.push(row)
    row=[]
    if(c==='\r'&&text[i+1]==='\n')i++
   }
  }else if(end)throw Error('bad quote')
  else if(c==='"'&&!field)quoted=true
  else field+=c
 }
 if(quoted||JSON.stringify(lines.shift())!==JSON.stringify(Object.values(columns)))throw Error('bad csv')
 for(const cells of lines){
  if(cells.length!==keys.length||!cells[1].trim()||!['학생','확인 필요'].includes(cells[0]))throw Error('invalid row')
  const item={}
  keys.forEach((k,i)=>{if(i&&cells[i])item[k]=cells[i].replace(/^'(?=['\t\r\n]|\s*[=+@-])/,'')})
  data[cells[0]==='학생'?'rows':'pending'].push(item)
 }
 return data
}
