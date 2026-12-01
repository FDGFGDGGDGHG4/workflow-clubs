import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { H3Event } from 'h3'
import type { PoolClient } from 'pg'
import { database, transaction } from './db'
import { session } from './auth'
import { validated } from './validation'
import { transitions, priorities, statuses } from '#shared/utils/workflow'
import type { SessionUser } from '#shared/utils/workflow'
import type { ApiRequest } from '#shared/types/api'

const projection = 'id,version,title,description,status,priority,customer_id AS "customerId",assignee_id AS "assigneeId",category_id AS "categoryId",creator_id AS "creatorId"'
export function visible(user: SessionUser, record: any) {
 return user.role === 'Admin' || user.role === 'Operator'
  || user.role === 'Client' && record.creatorId === user.id
  || user.role === 'Agent' && record.assigneeId === user.id
}
async function record(db: Pick<PoolClient,'query'>, id: string, user: SessionUser, lock=false) {
 const {rows}=await db.query('SELECT '+projection+' FROM requests WHERE id=$1'+(lock?' FOR UPDATE':''),[id])
 if(!rows[0] || !visible(user,rows[0])) throw createError({statusCode:404,statusMessage:'Request not found'})
 return rows[0]
}
export async function readRecord(event: H3Event, id: string) {
 const user=await session(event), db=database()
 const request=await record(db,id,user)
 const comments=await db.query('SELECT c.id,u.name AS author,c.text,c.created_at AS "createdAt" FROM comments c JOIN users u ON u.id=c.author_id WHERE c.request_id=$1 ORDER BY c.created_at,c.id',[id])
 const history=await db.query('SELECT id,text,created_at AS "createdAt" FROM history WHERE request_id=$1 ORDER BY created_at,id',[id])
 return {request,activity:{comments:comments.rows,history:history.rows}}
}
export async function readRequests(event: H3Event): Promise<ApiRequest[]> {
 const user=await session(event)
 const condition=user.role==='Client'?' WHERE creator_id=$1':user.role==='Agent'?' WHERE assignee_id=$1':''
 return (await database().query('SELECT '+projection+' FROM requests'+condition,condition?[user.id]:[])).rows
}
const patchSchema=z.object({
 version:z.number().int().positive(),priority:z.enum(priorities).optional(),
 status:z.enum(statuses).optional(),assigneeId:z.string().min(1).nullable().optional(),
 resolution:z.string().trim().max(4000).optional(),waitingReason:z.string().trim().max(4000).optional(),
 comment:z.string().trim().max(4000).optional()
}).strict().refine(b=>['priority','status','assigneeId'].filter(k=>Object.hasOwn(b,k)).length===1,'Change exactly one field')
export async function changeRequest(event: H3Event,id: string) {
 const user=await session(event),b=await validated(event,patchSchema)
 if(user.role==='Client') throw createError({statusCode:403,statusMessage:'Access denied'})
 return transaction(async db=>{
  const r=await record(db,id,user,true)
  if(b.version!==r.version) throw createError({statusCode:409,statusMessage:'Request changed'})
  let status=r.status,assignee=r.assigneeId,priority=r.priority
  if(b.assigneeId!==undefined) {
   if(!['Operator','Admin'].includes(user.role)) throw createError({statusCode:403,statusMessage:'Only operators can assign agents'})
   if(['Решена','Закрыта'].includes(status)) throw createError({statusCode:409,statusMessage:'Reopen request before assigning'})
   if(b.assigneeId) {
    const {rows}=await db.query("SELECT id FROM users WHERE id=$1 AND active=true AND role='Agent' FOR SHARE",[b.assigneeId])
    if(!rows[0]) throw createError({statusCode:422,statusMessage:'Assignee must be an active agent'})
   }
   assignee=b.assigneeId
   if(!assignee) status='Новая'
   else if(status==='Новая') status='Назначена'
  }
  if(b.priority) {
   if(!['Operator','Admin'].includes(user.role)) throw createError({statusCode:403,statusMessage:'Only operators can change priority'})
   priority=b.priority
  }
  if(b.status) {
   if(!transitions[r.status as keyof typeof transitions].includes(b.status as never)) throw createError({statusCode:409,statusMessage:'Invalid status transition'})
   if(b.status==='Назначена') throw createError({statusCode:422,statusMessage:'Assign an active agent first'})
   if(user.role==='Agent' && b.status==='Закрыта') throw createError({statusCode:403,statusMessage:'Only operators can close requests'})
   if(b.status==='Решена' && !b.resolution) throw createError({statusCode:422,statusMessage:'Resolution is required'})
   if(b.status==='Ожидает ответа' && !b.waitingReason) throw createError({statusCode:422,statusMessage:'Waiting reason is required'})
   status=b.status
  }
  const {rows}=await db.query('UPDATE requests SET status=$2,priority=$3,assignee_id=$4,resolution=COALESCE($5,resolution),waiting_reason=COALESCE($6,waiting_reason),version=version+1 WHERE id=$1 RETURNING '+projection,[id,status,priority,assignee,b.resolution??null,b.waitingReason??null])
  const text=b.status?'Статус: '+status+(b.resolution?' · '+b.resolution:'')+(b.waitingReason?' · '+b.waitingReason:''):b.priority?'Приоритет: '+priority:'Исполнитель: '+(assignee??'Не назначен')
  await db.query('INSERT INTO history(id,request_id,text) VALUES($1,$2,$3)',[randomUUID(),id,user.name+' · '+text])
  if(b.comment) await db.query('INSERT INTO comments(id,request_id,author_id,text) VALUES($1,$2,$3,$4)',[randomUUID(),id,user.id,b.comment])
  return rows[0]
 })
}
export async function appendComment(event: H3Event,id: string) {
 const user=await session(event),b=await validated(event,z.object({text:z.string().trim().min(1).max(4000),operationId:z.string().uuid()}).strict())
 await transaction(async db=>{
  await record(db,id,user,true)
  const existing=await db.query('SELECT request_id,author_id,text FROM comments WHERE id=$1',[b.operationId])
  if(existing.rows[0] && (existing.rows[0].request_id!==id||existing.rows[0].author_id!==user.id||existing.rows[0].text!==b.text)) throw createError({statusCode:409,statusMessage:'Operation id conflict'})
  await db.query('INSERT INTO comments(id,request_id,author_id,text) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',[b.operationId,id,user.id,b.text])
 })
 return (await readRecord(event,id)).activity
}
export async function createRequest(event: H3Event) {
 const user=await session(event)
 if(user.role==='Agent') throw createError({statusCode:403,statusMessage:'Access denied'})
 const b=await validated(event,z.object({title:z.string().trim().min(3).max(120),description:z.string().trim().min(5).max(4000),categoryId:z.string().min(1),priority:z.enum(priorities),customerId:z.string().optional()}).strict())
 const customer=user.role==='Client'?user.customerId:b.customerId
 if(!customer) throw createError({statusCode:422,statusMessage:'Customer is required'})
 return transaction(async db=>{
  const category=await db.query('SELECT id FROM categories WHERE id=$1',[b.categoryId])
  const company=await db.query('SELECT id FROM customers WHERE id=$1',[customer])
  if(!category.rows[0]||!company.rows[0]) throw createError({statusCode:422,statusMessage:'Invalid category or customer'})
  const {rows}=await db.query('INSERT INTO requests(title,description,category_id,priority,customer_id,creator_id) VALUES($1,$2,$3,$4,$5,$6) RETURNING '+projection,[b.title,b.description,b.categoryId,b.priority,customer,user.id])
  await db.query('INSERT INTO history(id,request_id,text) VALUES($1,$2,$3)',[randomUUID(),rows[0].id,'Заявка создана · '+user.name])
  setResponseStatus(event,201)
  return rows[0]
 })
}
