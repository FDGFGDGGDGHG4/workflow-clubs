import { database } from '../../utils/db'
import { digest } from '../../utils/auth'
export default defineEventHandler(async event=>{
 const token=getCookie(event,'workflow_session')
 if(token) await database().query('DELETE FROM sessions WHERE token_hash=$1',[digest(token)])
 deleteCookie(event,'workflow_session',{path:'/'})
 return {ok:true}
})
