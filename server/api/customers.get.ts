import { session } from '../utils/auth'
import { database } from '../utils/db'
export default defineEventHandler(async event=>{
 const user=await session(event)
 if(['Admin','Operator'].includes(user.role))return (await database().query('SELECT id,name FROM customers ORDER BY name')).rows
 return (await database().query('SELECT DISTINCT c.id,c.name FROM customers c LEFT JOIN requests r ON r.customer_id=c.id WHERE c.id=$1 OR r.assignee_id=$2',[user.customerId,user.role==='Agent'?user.id:null])).rows
})
