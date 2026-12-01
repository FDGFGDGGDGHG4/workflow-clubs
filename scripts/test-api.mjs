import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import pg from 'pg'
const base=process.env.TEST_BASE_URL||'http://localhost:3000'
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL||'postgres://workflow:workflow@localhost:5432/workflow'})
const jars={},created=[],sessions=[]
async function call(path,method='GET',body,who){
 const response=await fetch(base+path,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(jars[who]?{Cookie:jars[who]}:{})},body:body?JSON.stringify(body):undefined})
 const cookie=response.headers.get('set-cookie')
 if(cookie&&who)jars[who]=cookie.split(';')[0]
 return {status:response.status,data:await response.json()}
}
async function login(who){
 const r=await call('/api/auth/login','POST',{email:who+'@workflow.local',password:process.env.SEED_PASSWORD||'Workflow123!'},who)
 assert.equal(r.status,200,JSON.stringify(r.data));sessions.push(who)
}
try{
 for(const endpoint of ['/api/requests','/api/users','/api/customers','/api/categories','/api/requests/WF-1042','/api/comments?requestId=WF-1042']){
  assert.equal((await call(endpoint)).status,401,endpoint)
 }
 for(const who of ['client','other','agent','operator','admin'])await login(who)
 assert.equal((await call('/api/requests/WF-1042','GET',undefined,'other')).status,404)
 assert.equal((await call('/api/users/client','PATCH',{active:false},'agent')).status,403)
 assert.equal((await call('/api/categories','POST',{name:'Forbidden'},'agent')).status,403)
 assert.equal((await call('/api/auth/login','POST',{email:'inactive@workflow.local',password:process.env.SEED_PASSWORD||'Workflow123!'})).status,401)
 const made=await call('/api/requests','POST',{title:'Integration '+randomUUID(),description:'Test request description',categoryId:'access',priority:'Обычный'},'client')
 assert.equal(made.status,201,JSON.stringify(made.data));created.push(made.data.id)
 const id=made.data.id,url='/api/requests/'+id
 assert.equal((await call(url,'GET',undefined,'other')).status,404)
 assert.equal((await call(url,'PATCH',{version:1,assigneeId:'agent'},'client')).status,403)
 assert.equal((await call(url,'PATCH',{version:1,assigneeId:'inactive'},'operator')).status,422)
 let r=await call(url,'PATCH',{version:1,assigneeId:'agent'},'operator')
 assert.equal(r.status,200,JSON.stringify(r.data));assert.equal(r.data.status,'Назначена')
 assert.equal((await call(url,'PATCH',{version:1,priority:'Высокий'},'operator')).status,409)
 r=await call(url,'PATCH',{version:r.data.version,status:'В работе'},'agent');assert.equal(r.status,200)
 const version=r.data.version
 assert.equal((await call(url,'PATCH',{version,status:'Решена'},'agent')).status,422)
 assert.equal((await call(url,'PATCH',{version,status:'Ожидает ответа'},'agent')).status,422)
 assert.equal((await call(url,'PATCH',{version,priority:'Высокий'},'agent')).status,403)
 r=await call(url,'PATCH',{version,status:'Ожидает ответа',waitingReason:'Waiting for client'},'agent');assert.equal(r.status,200)
 r=await call(url,'PATCH',{version:r.data.version,status:'В работе'},'agent');assert.equal(r.status,200)
 r=await call(url,'PATCH',{version:r.data.version,status:'Решена',resolution:'Access restored'},'agent');assert.equal(r.status,200)
 const comment={text:'Verified result',operationId:randomUUID()}
 assert.equal((await call(url+'/comments','POST',comment,'client')).status,200)
 const repeated=await call(url+'/comments','POST',comment,'client')
 assert.equal(repeated.data.comments.filter(c=>c.id===comment.operationId).length,1)
 assert.equal((await call(url+'/comments','POST',{...comment,operationId:randomUUID()},'other')).status,404)
 assert.equal((await call(url,'PATCH',{version:r.data.version,status:'Закрыта'},'agent')).status,403)
 assert.equal((await call(url,'PATCH',{version:r.data.version,status:'Закрыта'},'operator')).status,200)
 const cookie=jars.client
 await call('/api/auth/logout','POST',{},'client');jars.client=cookie
 assert.equal((await call('/api/auth/session','GET',undefined,'client')).status,401)
 console.log('PASS: anonymous access, ownership, roles, inactive agent, versions, transitions, required explanations, comment idempotency, logout')
}finally{
 for(const who of sessions)await call('/api/auth/logout','POST',{},who).catch(()=>{})
 for(const id of created)await pool.query('DELETE FROM requests WHERE id=$1',[id])
 await pool.end()
}
