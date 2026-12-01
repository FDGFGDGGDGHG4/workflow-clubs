export default defineEventHandler(event => {
 if (!event.path.startsWith('/api/')) return
 setHeader(event,'Cache-Control','no-store')
 if (['POST','PATCH','PUT','DELETE'].includes(event.method)) {
  const origin=getHeader(event,'origin')
  if(origin && origin !== getRequestURL(event).origin) throw createError({statusCode:403,statusMessage:'Invalid origin'})
  if(!getHeader(event,'content-type')?.startsWith('application/json')) throw createError({statusCode:415,statusMessage:'JSON required'})
 }
})
