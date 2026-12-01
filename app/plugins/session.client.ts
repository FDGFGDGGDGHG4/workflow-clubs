export default defineNuxtPlugin(nuxtApp => {
 const revision = useState<number>('session-revision', () => 0)
 const user = useState('session-user')
 let redirecting = false
 async function expireSession() {
  if (redirecting) return
  redirecting = true
  revision.value++
  user.value = null
  await nuxtApp.runWithContext(async () => {
   clearNuxtData()
   await navigateTo('/login?expired=1', { external: true, replace: true })
  })
 }
 // Nuxt useFetch owns its imported fetch client; its errors are exposed here.
 watch(() => nuxtApp.payload._errors, errors => {
  if (Object.values(errors).some(error => error?.statusCode === 401)) {
   void expireSession()
  }
 }, { deep: true })
 const original = globalThis.$fetch
 globalThis.$fetch = original.create({
  async onResponseError({ response, request }) {
   if (response.status === 401 && String(request).startsWith('/api/') && !String(request).startsWith('/api/auth/')) {
    await expireSession()
   }
  },
 })
})
