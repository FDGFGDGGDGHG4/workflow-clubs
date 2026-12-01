import { appendComment } from '../../utils/request-repository'
export default defineEventHandler(event=>{
 const id=getQuery(event).requestId
 if(typeof id!=='string')throw createError({statusCode:422,statusMessage:'requestId required'})
 return appendComment(event,id)
})
