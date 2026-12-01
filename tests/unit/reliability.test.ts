import { test } from 'node:test'
import assert from 'node:assert/strict'
import { useCommentSubmission } from '../../app/composables/useCommentSubmission.ts'
import { transitions } from '../../shared/utils/workflow.ts'

function deferred<T>() {
 let resolve!: (value: T) => void
 const promise = new Promise<T>(done => { resolve = done })
 return { promise, resolve }
}
function memory() {
 const values = new Map<string, string>()
 return { getItem: (key: string) => values.get(key) ?? null,
 setItem: (key: string, value: string) => { values.set(key, value) },
 removeItem: (key: string) => { values.delete(key) } }
}
test('double submit sends one comment while the first request is pending', async () => {
 const response = deferred<string>()
 let calls = 0
 const draft = useCommentSubmission('test', () => { calls++; return response.promise })
 draft.text.value = 'Hello'
 const first = draft.submit()
 await draft.submit()
 assert.equal(calls, 1)
 assert.equal(draft.busy.value, true)
 response.resolve('saved')
 assert.equal(await first, 'saved')
 assert.equal(draft.text.value, '')
 assert.equal(draft.busy.value, false)
})
test('lost response, refresh and retry reuse the same operation id', async () => {
 const storage = memory()
 let sent: any
 const first = useCommentSubmission('test', async value => { sent = value; throw { statusCode: 500 } }, storage, () => 'stable-id')
 first.text.value = 'Keep this text'
 await first.submit()
 assert.match(first.error.value, /Текст сохранён/)
 const refreshed = useCommentSubmission('test', async value => {
   assert.deepEqual(value, sent)
   return 'saved'
 }, storage)
 assert.equal(refreshed.text.value, 'Keep this text')
 await refreshed.submit()
 assert.equal(storage.getItem('test'), null)
})
test('401 and 409 preserve comment and provide an actionable error', async () => {
 for (const statusCode of [401, 409]) {
  const draft = useCommentSubmission('test', async () => { throw { statusCode } })
  draft.text.value = 'Unsaved'
  await draft.submit()
  assert.equal(draft.text.value, 'Unsaved')
  assert.ok(draft.error.value)
  assert.equal(draft.busy.value, false)
 }
})
test('a late comment response preserves a newer draft across refresh', async () => {
 const storage = memory()
 const response = deferred<string>()
 const draft = useCommentSubmission('test', () => response.promise, storage)
 draft.text.value = 'First comment'
 const pending = draft.submit()
 draft.text.value = 'Next comment'
 draft.persist()
 response.resolve('saved')
 await pending
 assert.equal(draft.text.value, 'Next comment')
 const restored = useCommentSubmission('test', async () => 'saved', storage)
 assert.equal(restored.text.value, 'Next comment')
})

test('workflow permits resolution only from working and closed is terminal', () => {
 assert.deepEqual(transitions['Закрыта'], [])
 assert.ok(transitions['В работе'].includes('Решена'))
 assert.ok(!transitions['Новая'].includes('Решена' as never))
 assert.deepEqual(transitions['Ожидает ответа'], ['В работе'])
})
