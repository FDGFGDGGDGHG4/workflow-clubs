export default defineNuxtPlugin(nuxtApp=>{
 nuxtApp.hook('app:error', async error=>{
 if((error as any)?.statusCode===401 && !['/login','/register'].includes(useRoute().path)) await navigateTo('/login?expired=1')
 })
})
