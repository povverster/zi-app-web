import { useEffect, useRef, useState } from 'react'
import { writeApiJson } from '../api/client'
import { accountErrorKey } from './errors'

export function useAccountWrite() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])
  async function submit(
    method: 'POST' | 'PUT',
    path: string,
    body: unknown,
    done: (response: unknown) => void,
  ) {
    if (pending.current) return
    const request = new AbortController()
    pending.current = request
    setBusy(true)
    setError('')
    try {
      const response = await writeApiJson<unknown>(method, path, body, {
        signal: request.signal,
      })
      if (!request.signal.aborted) done(response)
    } catch (failure) {
      if (!request.signal.aborted) setError(accountErrorKey(failure))
    } finally {
      pending.current = null
      if (!request.signal.aborted) setBusy(false)
    }
  }
  return { busy, error, setError, submit }
}
