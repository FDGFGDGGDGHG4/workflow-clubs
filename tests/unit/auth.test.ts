import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ref } from 'vue'
import { useAuth } from '../../app/composables/useAuth.ts'

// Stub Nuxt's environment; assert public session behavior, not component markup.
test('session composable rejects stale responses after logout and newer loads', async () => {
 const globals = globalThis as any
 const names = ['useState', 'useRequestFetch', '$fetch', 'clearNuxtData', 'navigateTo']
 const originals = new Map(names.map(name => [name, globals[name]]))
 const states = new Map<string, any>()
 const pending: Array<(value: unknown) => void> = []
 let destination = ''
 globals.useState = (key: string, init: () => unknown) => {
  if (!states.has(key)) states.set(key, ref(init()))
  return states.get(key)
 }
 globals.useRequestFetch = () => () => new Promise(resolve => pending.push(resolve))
 globals.$fetch = async () => ({ ok: true })
 globals.clearNuxtData = () => {}
 globals.navigateTo = async (path: string) => { destination = path }
 try {
  const auth = useAuth()
  const oldLoad = auth.load()
  await auth.logout()
  pending.shift()!({ id: 'old-user', role: 'Admin' })
  await oldLoad
  assert.equal(auth.user.value, null)
  assert.equal(destination, '/login')
  const first = auth.load()
  const second = auth.load()
  const resolveFirst = pending.shift()!
  const resolveSecond = pending.shift()!
  resolveSecond({ id: 'current-user', role: 'Client' })
  await second
  resolveFirst({ id: 'old-user', role: 'Admin' })
  await first
  assert.equal(auth.user.value?.id, 'current-user')
 } finally {
  for (const name of names) {
   if (originals.get(name) === undefined) delete globals[name]
   else globals[name] = originals.get(name)
  }
 }
})
