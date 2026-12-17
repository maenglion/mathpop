import {createHash,createSign,timingSafeEqual} from 'node:crypto'
import {encode,decode} from '../../src/handoff-csv.js'

const digest=s=>createHash('sha256').update(s).digest()
const reply=(status,body={})=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
const base64=value=>Buffer.from(JSON.stringify(value)).toString('base64url')
async function accessToken(credentials){
 const now=Math.floor(Date.now()/1000)
 const aud='https://oauth2.googleapis.com/token'
 const claims={iss:credentials.client_email,scope:'https://www.googleapis.com/auth/drive',aud,iat:now,exp:now+600}
 const input=base64({alg:'RS256',typ:'JWT'})+'.'+base64(claims)
 const signature=createSign('RSA-SHA256').update(input).sign(credentials.private_key,'base64url')
 const result=await fetch(aud,{method:'POST',body:new URLSearchParams({
  grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:input+'.'+signature
 })})
 if(!result.ok)throw Error()
 return (await result.json()).access_token
}

export default async function handler(req){
 const {HANDOFF_CODE:code,DRIVE_FILE_ID:id,DRIVE_SERVICE_ACCOUNT:credentials}=process.env
 if(!code||code.length<20||!id||!credentials)return reply(503)
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return reply(405)
 if(req.headers.get('sec-fetch-site')==='cross-site')return reply(403)
 let payload
 try{payload=await req.json()}catch{return reply(400)}
 if(typeof payload?.code!=='string'||!timingSafeEqual(digest(payload.code),digest(code)))return reply(401)
 try{
  const headers={Authorization:'Bearer '+await accessToken(JSON.parse(credentials))}
  const path='/drive/v3/files/'+encodeURIComponent(id)
  const current=await fetch('https://www.googleapis.com'+path+'?alt=media',{headers})
  if(!current.ok)return reply(502)
  const raw=await current.text()
  const revision=digest(raw).toString('hex')
  const data=decode(raw)
  if(payload.action==='open')return reply(200,{data,revision})
  if(payload.action!=='save'||!payload.data)return reply(400)
  if(payload.revision!==revision)return reply(409)
  let csv
  try{
   if(payload.data.rows.length<data.rows.length)return reply(400)
   csv=encode(payload.data)
   if(Buffer.byteLength(csv)>1000000)return reply(413)
  }catch{return reply(400)}
  const etag=current.headers.get('etag')
  if(etag)headers['If-Match']=etag
  const updated=await fetch('https://www.googleapis.com/upload'+path+'?uploadType=media',{
   method:'PATCH',headers:{...headers,'Content-Type':'text/csv; charset=utf-8'},body:csv
  })
  if(updated.status===412)return reply(409)
  if(!updated.ok)return reply(502)
  return reply(200,{data:decode(csv),revision:digest(csv.slice(1)).toString('hex')})
 }catch{return reply(502)}
}
