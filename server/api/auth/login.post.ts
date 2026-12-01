import { z } from 'zod'
import { validated } from '../../utils/validation'
import { database } from '../../utils/db'
import { startSession, verifyPassword, passwordHash } from '../../utils/auth'
const dummy=passwordHash('invalid-password')
export default defineEventHandler(async event=>{
 const body=await validated(event,z.object({email:z.string().email().max(254),password:z.string().min(1).max(256)}).strict())
 const {rows}=await database().query('SELECT * FROM users WHERE email=$1',[body.email.toLowerCase()])
 const user=rows[0]
 const valid=verifyPassword(body.password,user?.password_hash||dummy)
 if(!valid||!user?.active) throw createError({statusCode:401,statusMessage:'Invalid credentials'})
 await startSession(event,user.id)
 return {id:user.id,name:user.name,email:user.email,role:user.role,customerId:user.customer_id}
})
