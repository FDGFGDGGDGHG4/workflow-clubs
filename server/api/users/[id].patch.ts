import { z } from 'zod'
import { requireRole } from '../../utils/auth'
import { validated } from '../../utils/validation'
import { transaction } from '../../utils/db'
import { roles } from '#shared/utils/workflow'
export default defineEventHandler(async event=>{
 const actor=await requireRole(event,['Admin']),id=getRouterParam(event,'id')||''
 const b=await validated(event,z.object({active:z.boolean().optional(),role:z.enum(roles).optional()}).strict().refine(v=>v.active!==undefined||v.role!==undefined))
 if(actor.id===id)throw createError({statusCode:409,statusMessage:'Cannot change own access'})
 return transaction(async db=>{
 const found=await db.query('SELECT * FROM users WHERE id=$1 FOR UPDATE',[id])
 if(!found.rows[0])throw createError({statusCode:404,statusMessage:'User not found'})
 if(b.role==='Client'&&!found.rows[0].customer_id)throw createError({statusCode:422,statusMessage:'Client requires customer'})
 if(b.role&&b.role!=='Agent'){
 const assigned=await db.query("SELECT id FROM requests WHERE assignee_id=$1 AND status NOT IN ('Решена','Закрыта')",[id])
 if(assigned.rows.length)throw createError({statusCode:409,statusMessage:'Reassign open requests first'})
 }
 const {rows}=await db.query('UPDATE users SET active=COALESCE($2,active),role=COALESCE($3,role) WHERE id=$1 RETURNING id,name,email,role,active',[id,b.active??null,b.role??null])
 await db.query('DELETE FROM sessions WHERE user_id=$1',[id])
 return rows[0]
 })
})
