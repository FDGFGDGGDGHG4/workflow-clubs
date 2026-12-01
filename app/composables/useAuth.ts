import type { SessionUser } from '#shared/utils/workflow'

export function useAuth() {
  const user = useState<SessionUser | null>('session-user', () => null)
  // Shared by every consumer, isolated per SSR request through Nuxt state.
  const revision = useState('session-revision', () => 0)
  const fetcher = useRequestFetch()
  async function load() {
    const current = ++revision.value
    try {
      const saved = await fetcher<SessionUser>('/api/auth/session', { retry: 0 })
      if (current === revision.value) user.value = saved
    } catch (error: any) {
      if (current !== revision.value) return
      if ((error.statusCode ?? error.status) !== 401) throw error
      user.value = null
    }
  }
  async function logout() {
    ++revision.value
    await $fetch('/api/auth/logout', { method: 'POST', body: {}, retry: 0 })
    ++revision.value
    user.value = null
    clearNuxtData()
    // Full navigation discards private component state and history cache.
    await navigateTo('/login', { external: true, replace: true })
  }
  return { user, load, logout }
}
