/** Only the most recently started operation may publish its result. */
export function latestOperation() {
  let revision = 0
  return {
    begin() { const current = ++revision; return () => current === revision },
    invalidate() { revision++ },
  }
}

/** Share concurrent attempts; failures release the lock so the user can retry. */
export function singleFlight<T>(run: () => Promise<T>) {
  let pending: Promise<T> | undefined
  return () => {
    if (!pending) pending = Promise.resolve().then(run).finally(() => { pending = undefined })
    return pending
  }
}
