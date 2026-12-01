import { randomBytes, createHash, scryptSync, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'
import type { SessionUser, Role } from '#shared/utils/workflow'
import { database } from './db'
export const digest = (token: string) => createHash('sha256').update(token).digest('hex')
export function passwordHash(password: string) {
 const salt = randomBytes(16).toString('hex')
 return salt + ':' + scryptSync(password, salt, 64).toString('hex')
}
export function verifyPassword(password: string, stored: string) {
 const [salt, hash] = stored.split(':')
 if (!salt || !hash) return false
 const expected = Buffer.from(hash, 'hex'), actual = scryptSync(password, salt, 64)
 return expected.length === actual.length && timingSafeEqual(expected, actual)
}
export async function session(event: H3Event): Promise<SessionUser> {
 const token = getCookie(event, 'workflow_session')
 if (!token) throw createError({ statusCode: 401, statusMessage: 'Authentication required' })
 const { rows } = await database().query(
 'SELECT u.id,u.name,u.email,u.role,u.customer_id AS "customerId" FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now() AND u.active=true', [digest(token)])
 if (!rows[0]) throw createError({ statusCode: 401, statusMessage: 'Session expired' })
 return rows[0]
}
export async function requireRole(event: H3Event, roles: Role[]) {
 const user = await session(event)
 if (!roles.includes(user.role)) throw createError({ statusCode: 403, statusMessage: 'Access denied' })
 return user
}
export async function startSession(event: H3Event, userId: string) {
 const previous=getCookie(event,'workflow_session')
 if(previous) await database().query('DELETE FROM sessions WHERE token_hash=$1',[digest(previous)])
 const token=randomBytes(32).toString('hex')
 await database().query("INSERT INTO sessions VALUES($1,$2,now()+interval '7 days')",[digest(token),userId])
 setCookie(event,'workflow_session',token,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/',maxAge:604800})
}
