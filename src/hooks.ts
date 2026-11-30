import { useCallback, useEffect, useState } from 'react'
import { ApiError } from './api'

const message = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong.')

/** Loads data once, and again every `pollMs` when given. */
export function useLoad<T>(load: () => Promise<T>, pollMs?: number) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    try {
      setData(await load())
      setError('')
    } catch (e) {
      setError(message(e))
      if (e instanceof ApiError && e.status === 401) window.dispatchEvent(new Event('signed-out'))
    }
  }, [load])

  useEffect(() => {
    void reload()
    if (!pollMs) return
    const timer = setInterval(() => void reload(), pollMs)
    return () => clearInterval(timer)
  }, [reload, pollMs])

  return { data, error, reload }
}

/** Runs one action at a time and keeps its error. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const run = async (action: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }

  return { busy, error, run, setError }
}
