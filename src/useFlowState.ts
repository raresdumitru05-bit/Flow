import { useCallback, useEffect, useState } from 'react'
import { call } from './api'

/** Cere starea o dată pe secundă. shortcut: polling; treci la SSE dacă întârzierea de 1 s deranjează. */
export function useFlowState<T>(path: string, key?: string | null) {
  const [state, setState] = useState<T | null>(null)
  const [error, setError] = useState<{ message: string; status?: number } | null>(null)

  const refresh = useCallback(async () => {
    try {
      setState(await call<T>(path, { key }))
      setError(null)
    } catch (e) {
      setError({ message: (e as Error).message, status: (e as { status?: number }).status })
    }
  }, [path, key])

  useEffect(() => {
    void refresh()
    const t = setInterval(refresh, 1000)
    return () => clearInterval(t)
  }, [refresh])

  return { state, error, refresh }
}
