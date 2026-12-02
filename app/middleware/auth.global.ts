export default defineNuxtRouteMiddleware(async to => {
 const privateRoots = ['/requests', '/dashboard', '/profile', '/admin']
 if (!privateRoots.some(root => to.path === root || to.path.startsWith(root + '/'))) return
 const { user, load } = useAuth()
 await load()
 if (!user.value) return navigateTo({ path: '/login', query: { expired: '1' } })
 if (to.path === '/admin' && user.value.role !== 'Admin') return navigateTo('/requests')
})
