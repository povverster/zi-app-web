import { useEffect, useRef, useState } from 'react'
import { writeApiJson } from '../../api/client'
import { tradingError } from '../../api/trading'

export function useTradePost(
  errorKey: (error: unknown) => string = tradingError,
  method: 'POST' | 'PUT' = 'POST',
) {
  const pending = useRef<AbortController | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => () => pending.current?.abort(), [])
  async function post<T>(
    path: string,
    body: unknown,
    parse: (raw: unknown) => T,
    done: (value: T) => void,
    failed?: (error: unknown) => void,
  ) {
    if (pending.current) return
    const request = new AbortController()
    pending.current = request
    setBusy(true)
    setError('')
    try {
      const value = parse(
        await writeApiJson(method, path, body, { signal: request.signal }),
      )
      if (!request.signal.aborted) done(value)
    } catch (err) {
      if (!request.signal.aborted) {
        setError(errorKey(err))
        failed?.(err)
      }
    } finally {
      pending.current = null
      if (!request.signal.aborted) setBusy(false)
    }
  }
  return { post, busy, error, setError }
}
