import { ref } from 'vue'

interface Draft { text: string; operationId: string }
interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/** A draft and its operation id survive refresh, including an ambiguous network failure. */
export function useCommentSubmission<T>(
  key: string,
  send: (draft: Draft) => Promise<T>,
  storage?: StorageLike,
  uuid: () => string = () => crypto.randomUUID(),
) {
  const text = ref('')
  const busy = ref(false)
  const error = ref('')
  let operation: Draft | undefined
  function restore(savedStorage?: StorageLike) {
    storage = savedStorage
    try {
      const saved = JSON.parse(storage?.getItem(key) || 'null')
      if (saved && typeof saved.text === 'string' && typeof saved.operationId === 'string') {
        operation = saved
        text.value = saved.text
      }
    } catch { /* Unavailable storage must not prevent commenting. */ }
  }
  restore(storage)
  function persist() {
    if (!operation || operation.text !== text.value.trim()) {
      operation = { text: text.value.trim(), operationId: uuid() }
    }
    try { storage?.setItem(key, JSON.stringify(operation)) } catch {}
  }
  async function submit() {
    if (busy.value || !text.value.trim()) return
    busy.value = true
    error.value = ''
    persist()
    const submitted = { ...operation! }
    try {
      const result = await send(submitted)
      // A response must not erase text entered after submission began.
      if (text.value.trim() === submitted.text) {
        text.value = ''
        operation = undefined
        try { storage?.removeItem(key) } catch {}
      } else {
        persist()
      }
      return result
    } catch (cause: any) {
      const status = cause.statusCode ?? cause.status
      error.value = status === 401 ? 'Сессия истекла. Войдите снова.'
        : status === 409 ? 'Конфликт отправки. Обновите заявку. Текст сохранён.'
        : 'Не удалось отправить комментарий. Текст сохранён — попробуйте ещё раз.'
    } finally { busy.value = false }
  }
  return { text, busy, error, persist, submit, restore }
}
