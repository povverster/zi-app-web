import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { portfolioError } from '../api/portfolios'
import { getApiJson } from '../api/client'
import { Button } from './ui/button'
// The caller keys this component by request URL. Session changes also unmount it
// through RequireSession, so a previous account or page cannot supply this view.
export function ApiRead<T>({
  path,
  parse,
  refresh = 0,
  fallback,
  children,
  errorKey = portfolioError,
  loadingKey = 'tr.loading',
}: {
  errorKey?: (error: unknown) => string
  loadingKey?: string
  path: string
  parse: (raw: unknown, signal: AbortSignal) => T | Promise<T>
  /** Another number loads the same path again. The old content stays until then. */
  refresh?: number
  /** Stays usable below the error when loading fails. */
  fallback?: ReactNode
  children: (data: T) => ReactNode
}) {
  const { t } = useTranslation()
  const [result, setResult] = useState<{ data: T } | { error: string } | null>(
    null,
  )
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const request = new AbortController()
    void getApiJson<unknown>(path, request.signal)
      .then((raw) => parse(raw, request.signal))
      .then((data) => {
        if (!request.signal.aborted) setResult({ data })
      })
      .catch((error: unknown) => {
        if (!request.signal.aborted) setResult({ error: errorKey(error) })
      })
    return () => request.abort()
  }, [path, parse, refresh, attempt, errorKey])
  if (!result) return loadingKey ? <p role="status">{t(loadingKey)}</p> : null
  if ('error' in result)
    return (
      <>
        <div>
          <p role="alert">{t(result.error)}</p>
          <Button
            variant="secondary"
            onClick={() => {
              setResult(null)
              setAttempt((n) => n + 1)
            }}
          >
            {t('auth.retry')}
          </Button>
        </div>
        {fallback}
      </>
    )
  return children(result.data)
}
