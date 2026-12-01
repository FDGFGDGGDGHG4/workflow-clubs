import { z } from 'zod'
import { randomUUID } from 'node:crypto'
import { requireRole } from '../../utils/auth'
import { validated } from '../../utils/validation'
import { database } from '../../utils/db'
export default defineEventHandler(async event=>{
 await requireRole(event,['Admin'])
 const b=await validated(event,z.object({name:z.string().trim().min(2).max(160)}).strict())
 const {rows}=await database().query('INSERT INTO categories(id,name) VALUES($1,$2) RETURNING id,name',[randomUUID(),b.name])
 setResponseStatus(event,201);return rows[0]
})
