import { useCallback, useEffect, useState } from 'react'
import { api } from './api'

export function useApiData<T = any>(path: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!path) {
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    api<T>(path)
      .then((result) => { if (active) setData(result) })
      .catch((e: Error) => { if (active) setError(e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [path, tick])

  const reload = useCallback(() => setTick((value) => value + 1), [])
  return { data, setData, loading, error, reload }
}
