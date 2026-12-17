import test from 'node:test'
import assert from 'node:assert/strict'
import {generateKeyPairSync} from 'node:crypto'
import {encode,decode} from '../src/handoff-csv.js'
import handler from '../netlify/functions/handoff.mjs'
const sample={rows:[{name:'테스트',book:'A, "B"\nC',memo:'=1+2'}],pending:[]}
test('CSV round trip and spreadsheet escapes',()=>{
 assert.deepEqual(decode(encode(sample)),sample)
 assert.ok(encode(sample).includes("'=1+2"))
 assert.throws(()=>decode('bad header'))
})
test('access, shared readback, conflict detection',async t=>{
 const code='test'.repeat(8)
 const request=payload=>handler(new Request('https://example.invalid/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,...payload})}))
 process.env.HANDOFF_CODE=code
 process.env.DRIVE_FILE_ID='example'
 process.env.DRIVE_SERVICE_ACCOUNT=JSON.stringify({client_email:'test@example.invalid',private_key:generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({format:'pem',type:'pkcs8'})})
 let csv=encode(sample)
 t.mock.method(globalThis,'fetch',async(url,opt)=>{
  if(url.includes('oauth2'))return Response.json({access_token:'test'})
  if(opt.method==='PATCH'){csv=opt.body;return Response.json({})}
  return new Response(csv)
 })
 assert.equal((await request({code:'bad'})).status,401)
 const first=await (await request({action:'open'})).json()
 first.data.rows[0].memo='수정'
 const result=await (await request({...first,action:'save'})).json()
 assert.deepEqual(await (await request({action:'open'})).json(),result)
 assert.equal(result.data.rows[0].memo,'수정')
 assert.equal((await request({...first,action:'save'})).status,409)
})
