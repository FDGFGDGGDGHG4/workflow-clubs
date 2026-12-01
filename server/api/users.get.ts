import { session } from '../utils/auth'
import { database } from '../utils/db'
export default defineEventHandler(async event=>{
 const user=await session(event)
 if(user.role==='Admin') return (await database().query('SELECT id,name,email,role,active FROM users ORDER BY name')).rows
 if(user.role==='Operator') return (await database().query("SELECT id,name,active FROM users WHERE role='Agent' ORDER BY name")).rows
 return (await database().query("SELECT DISTINCT u.id,u.name FROM users u JOIN requests r ON r.assignee_id=u.id WHERE r.creator_id=$1 OR r.assignee_id=$1",[user.id])).rows
})
