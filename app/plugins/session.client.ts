export default defineNuxtPlugin(()=>{
 const original=globalThis.$fetch
 globalThis.$fetch=original.create({
  async onResponseError({response,request}){
   if(response.status===401 && String(request).startsWith('/api/') && !String(request).startsWith('/api/auth/')){
    useState('session-user').value=null
    clearNuxtData()
    await navigateTo('/login?expired=1')
   }
  }
 })
})
