import { z } from 'zod'
import type { H3Event } from 'h3'
export async function validated<T extends z.ZodType>(event: H3Event, schema: T): Promise<z.infer<T>> {
 const result=schema.safeParse(await readBody(event))
 if(!result.success) throw createError({statusCode:422,statusMessage:'Validation failed',data:result.error.flatten()})
 return result.data
}
