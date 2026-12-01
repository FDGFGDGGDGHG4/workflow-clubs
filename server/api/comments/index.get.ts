import { z } from 'zod'
import { readRecord } from '../../utils/request-repository'
export default defineEventHandler(async event=>{
 const q=z.object({requestId:z.string().min(1)}).safeParse(getQuery(event))
 if(!q.success)throw createError({statusCode:422,statusMessage:'requestId required'})
 return (await readRecord(event,q.data.requestId)).activity.comments
})
