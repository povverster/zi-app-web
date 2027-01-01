import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { postApiJson } from '../../api/client'
import { readPendingCount, readPendingRatesStep } from '../../api/pending-rates'
import { tradingError } from '../../api/trading'
import { ApiRead } from '../../components/api-read'
import { Button } from '../../components/ui/button'
import { Message } from './controls'

type Props = {
  portfolioId: string
  kind?: keyof typeof texts
  primary?: boolean
  onChange?: () => void
}
const texts = {
  trades: { pending: 'nr.pending', start: 'nr.start', left: 'nr.left' },
  dividends: {
    pending: 'nr.dividendPending',
    start: 'nr.dividendStart',
    left: 'nr.dividendLeft',
  },
}

function Rates({
  path,
  initial,
  kind = 'trades',
  primary,
  onChange,
}: Omit<Props, 'portfolioId'> & { path: string; initial: number }) {
  const { t, i18n } = useTranslation()
  const [pending, setPending] = useState(initial)
  const [added, setAdded] = useState(0)
  const [missing, setMissing] = useState<string[]>([])
  const [state, setState] = useState<'ready' | 'busy' | 'finished'>('ready')
  const [error, setError] = useState('')
  const request = useRef<AbortController | null>(null)
  const result = useRef<HTMLParagraphElement>(null)
  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    if (state === 'finished') result.current?.focus()
  }, [state])

  async function start() {
    const current = new AbortController()
    request.current = current
    setState('busy')
    setError('')
    setMissing([])
    let after: string | null = null
    try {
      // The server handles a few dates per request, so the page can show progress.
      do {
        const step = readPendingRatesStep(
          await postApiJson(
            path + '/resolve-pending',
            { after },
            { signal: current.signal, timeout: 30_000 },
          ),
        )
        if (current.signal.aborted) return
        if (after && step.nextAfter && step.nextAfter <= after)
          throw new Error('The rate request did not advance')
        after = step.nextAfter
        setAdded((total) => total + step.resolved)
        setPending(step.pending)
        setMissing((dates) => [...dates, ...step.missingDates])
      } while (after)
      setState('finished')
    } catch (reason) {
      if (current.signal.aborted) return
      setError(tradingError(reason))
      setState('ready')
    }
    onChange?.()
  }

  if (!initial) return null
  const date = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  })
  return (
    <section className="portfolio-panel">
      <h2>{t('nr.title')}</h2>
      {state === 'ready' && <p>{t(texts[kind].pending, { total: pending })}</p>}
      {(state !== 'ready' || added > 0) && (
        <p role="status" tabIndex={-1} ref={result}>
          {t(state === 'busy' ? 'nr.progress' : 'nr.added', {
            added,
            total: added + pending,
          })}
        </p>
      )}
      {state === 'finished' && pending > 0 && (
        <p>{t(texts[kind].left, { total: pending })}</p>
      )}
      {state === 'finished' && missing.length > 0 && (
        <p>
          {t('nr.missing', {
            dates: missing.map((day) => date.format(new Date(day))).join('; '),
          })}
        </p>
      )}
      {state !== 'finished' && (
        <div className="portfolio-actions">
          <Button
            variant={primary ? undefined : 'secondary'}
            disabled={state === 'busy'}
            onClick={() => void start()}
          >
            {t(state === 'busy' ? 'nr.busy' : texts[kind].start)}
          </Button>
        </div>
      )}
      <Message>{error}</Message>
    </section>
  )
}

/** Gets the NBU rates of all trades or dividends that have none. Renders nothing when no rate is missing. */
export function MissingRates({ portfolioId, ...props }: Props) {
  const path =
    '/api/portfolios/' +
    portfolioId +
    '/' +
    (props.kind ?? 'trades') +
    '/exchange-rates'
  return (
    <ApiRead
      path={path + '/pending'}
      parse={readPendingCount}
      errorKey={tradingError}
      loadingKey=""
    >
      {(initial) => <Rates path={path} initial={initial} {...props} />}
    </ApiRead>
  )
}
