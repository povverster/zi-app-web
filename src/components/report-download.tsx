import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from './ui/button'
import { getApiDownload } from '../api/client'
import { reportError } from '../api/reports'
export function ReportDownload({
  path,
  id,
  year,
  kind,
}: {
  path: string
  id: string
  year: number
  kind: 'draft' | 'configured-tax' | 'annual-preparation'
}) {
  const { t } = useTranslation()
  const pending = useRef<AbortController | null>(null)
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  useEffect(() => () => pending.current?.abort(), [])
  async function save(format: 'csv' | 'json') {
    if (pending.current) return
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setError('')
    try {
      const blob = await getApiDownload(
        kind === 'annual-preparation'
          ? path + '/export'
          : path + '/export?format=' + format,
        format === 'csv' ? 'text/csv' : 'application/json',
        controller.signal,
      )
      if (controller.signal.aborted) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download =
        'ziapp-' +
        kind +
        '-' +
        year +
        '-' +
        id.replaceAll('-', '') +
        '.' +
        format
      document.body.append(a)
      a.click()
      a.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (e) {
      if (!controller.signal.aborted) setError(reportError(e))
    } finally {
      pending.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  return (
    <>
      <div className="portfolio-actions">
        {(kind === 'annual-preparation'
          ? (['json'] as const)
          : (['csv', 'json'] as const)
        ).map((f) => (
          <Button
            key={f}
            variant="secondary"
            disabled={busy}
            onClick={() => void save(f)}
          >
            {t('rp.download', { format: f.toUpperCase() })}
          </Button>
        ))}
      </div>
      {kind !== 'annual-preparation' && <p>{t('rp.csvHelp')}</p>}
      {error && <p role="alert">{t(error)}</p>}
    </>
  )
}
