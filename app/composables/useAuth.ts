import type { SessionUser } from '#shared/utils/workflow'
export function useAuth() {
 const user=useState<SessionUser|null>('session-user',()=>null)
 const fetcher=useRequestFetch()
 async function load() { try {user.value=await fetcher<SessionUser>('/api/auth/session')}catch(e:any){if((e.statusCode??e.status)!==401)throw e;user.value=null} }
 async function logout() {
 await $fetch('/api/auth/logout',{method:'POST',body:{}})
 user.value=null;clearNuxtData();await navigateTo('/login')
 }
 return {user,load,logout}
}
