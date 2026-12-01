import { z } from 'zod'
import { randomUUID } from 'node:crypto'
import { validated } from '../../utils/validation'
import { transaction } from '../../utils/db'
import { passwordHash,startSession } from '../../utils/auth'
export default defineEventHandler(async event=>{
 const b=await validated(event,z.object({name:z.string().trim().min(2).max(120),company:z.string().trim().min(2).max(160),email:z.string().email().max(254),password:z.string().min(10).max(256)}).strict())
 const id=randomUUID(),customer=randomUUID()
 try {await transaction(async db=>{
 await db.query('INSERT INTO customers VALUES($1,$2)',[customer,b.company])
 await db.query("INSERT INTO users(id,name,email,password_hash,role,customer_id) VALUES($1,$2,$3,$4,'Client',$5)",[id,b.name,b.email.toLowerCase(),passwordHash(b.password),customer])
 })}catch(e:any){if(e.code==='23505')throw createError({statusCode:409,statusMessage:'Email already registered'});throw e}
 await startSession(event,id);setResponseStatus(event,201)
 return {id,name:b.name,email:b.email.toLowerCase(),role:'Client',customerId:customer}
})
