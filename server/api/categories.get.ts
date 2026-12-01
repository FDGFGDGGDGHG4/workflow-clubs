import { session } from '../utils/auth'
import { database } from '../utils/db'
export default defineEventHandler(async event=>{await session(event);return (await database().query('SELECT id,name FROM categories ORDER BY name')).rows})
