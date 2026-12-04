import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ApiRead } from '../components/api-read'
import { Button } from '../components/ui/button'
import { MoneyTable, Totals } from '../components/ledger-money'
import { getApiDownload } from '../api/client'
import { readComparison, reportError, type Draft } from '../api/reports'
import { displayDecimal, nbuLink } from '../api/trading'

function Download({ path, draft }: { path: string; draft: Draft }) {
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
        path + '/export?format=' + format,
        format === 'csv' ? 'text/csv' : 'application/json',
        controller.signal,
      )
      if (controller.signal.aborted) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download =
        'ziapp-draft-' +
        draft.taxYear +
        '-' +
        draft.id.replaceAll('-', '') +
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
        {(['csv', 'json'] as const).map((f) => (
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
      <p>{t('rp.csvHelp')}</p>
      {error && <p role="alert">{t(error)}</p>}
    </>
  )
}

function SavedRecords<T>({
  label,
  rows,
  render,
}: {
  label: string
  rows: T[]
  render: (row: T) => ReactNode
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false),
    [limit, setLimit] = useState(20)
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        {t(label)} ({rows.length})
      </summary>
      {open && (
        <>
          <ul className="ledger-records">{rows.slice(0, limit).map(render)}</ul>
          {limit < rows.length && (
            <Button variant="secondary" onClick={() => setLimit((n) => n + 20)}>
              {t('rp.more')}
            </Button>
          )}
        </>
      )}
    </details>
  )
}

export function ReportDetail({
  draft: d,
  base,
}: {
  draft: Draft
  base: string
}) {
  const { t, i18n } = useTranslation()
  const [check, setCheck] = useState(0)
  const path = '/api' + base + '/' + d.id
  const decimal = (v: string) => displayDecimal(v, i18n.resolvedLanguage)
  const instruments = new Map(
    d.instruments.map((i) => [i.id, i.symbol + ' · ' + i.exchangeCode]),
  )
  const rates = new Map(d.rates.map((r) => [r.id, r]))
  const trades = new Map(d.trades.map((r) => [r.id, r]))
  function source(tradeId: string, rateId: string) {
    const tr = trades.get(tradeId),
      rate = rates.get(rateId)
    return (
      <p>
        {tr && t('tr.' + tr.side) + ' · ' + tr.brokerDate} · {tradeId}
        <br />
        {t('tr.rate')} · {rate && decimal(rate.rateToUah) + ' · '}
        {rateId}
      </p>
    )
  }
  return (
    <>
      <Link to={base + '?year=' + d.taxYear}>{t('rp.history')}</Link>
      <h1>{t('rp.draftYear', { year: d.taxYear })}</h1>
      <section className="portfolio-panel">
        <h2>{d.name}</h2>
        <p>{t('rp.scope')}</p>
        <p>
          {t('pf.created')} ·{' '}
          <time dateTime={d.createdAtUtc}>
            {new Date(d.createdAtUtc).toLocaleString(i18n.resolvedLanguage)}
          </time>
        </p>
        <Totals caption="rp.totals" value={d.totals} />
        {!d.matches.length && <p>{t('rp.noSales')}</p>}
        <Download path={path} draft={d} />
      </section>
      <section className="portfolio-panel">
        <h2>{t('rp.comparison')}</h2>
        <Button variant="secondary" onClick={() => setCheck((n) => n + 1)}>
          {t('rp.check')}
        </Button>
        {check > 0 && (
          <ApiRead
            key={check}
            path={path + '/current-status'}
            parse={readComparison}
            errorKey={reportError}
            loadingKey="tr.loading"
          >
            {(c) =>
              c.reportId === d.id ? (
                <div role="status">
                  <p>{t('rp.' + c.status)}</p>
                  <p>
                    {t(c.currentVersion ? 'rp.sameVersion' : 'rp.oldVersion')}
                  </p>
                </div>
              ) : (
                <p role="alert">{t('rp.missing')}</p>
              )
            }
          </ApiRead>
        )}
      </section>
      <section className="portfolio-panel ledger-position">
        <h2>{t('rp.snapshot')}</h2>
        <SavedRecords
          label="hs.matches"
          rows={d.matches}
          render={(m) => (
            <li key={m.purchaseTradeId + '/' + m.saleTradeId}>
              <strong>
                {instruments.get(m.instrumentId) ?? m.instrumentId} ·{' '}
                {t('hs.matched')} {decimal(m.quantity)}
              </strong>
              {source(m.purchaseTradeId, m.purchaseRateId)}
              {source(m.saleTradeId, m.saleRateId)}
              <MoneyTable
                caption="hs.matchResult"
                rows={[
                  ['hs.cost', m.purchaseCostUsd, m.purchaseCostUah],
                  ['hs.buyFee', m.purchaseFeeUsd, m.purchaseFeeUah],
                  ['hs.proceeds', m.saleProceedsUsd, m.saleProceedsUah],
                  ['hs.sellFee', m.saleFeeUsd, m.saleFeeUah],
                  ['hs.profit', m.profitUsd, m.profitUah],
                ]}
              />
            </li>
          )}
        />
        <SavedRecords
          label="nav.trades"
          rows={d.trades}
          render={(tr) => (
            <li key={tr.id}>
              <strong>
                {instruments.get(tr.instrumentId) ?? tr.instrumentId} ·{' '}
                {t('tr.' + tr.side)}
              </strong>
              <p>
                {t('tr.brokerTime')} · {tr.executedAtOriginal ?? tr.brokerDate}
              </p>
              <p>
                {t('tr.quantity')} {decimal(tr.quantity)} · {t('tr.price')}{' '}
                {decimal(tr.unitPriceUsd)} · {t('tr.fee')} {decimal(tr.feeUsd)}
              </p>
              <p>
                {tr.id} · {t('tr.rate')} · {tr.exchangeRateId}
              </p>
            </li>
          )}
        />
        <SavedRecords
          label="tr.rate"
          rows={d.rates}
          render={(r) => (
            <li key={r.id}>
              <strong>
                {r.effectiveDate} · {decimal(r.rateToUah)}
              </strong>
              <p>{r.id}</p>
              <p>
                {t('tr.source')} · {r.source} · {r.retrievedAtUtc}
              </p>
              {nbuLink(r.sourceUrl) && (
                <a href={nbuLink(r.sourceUrl)} target="_blank" rel="noreferrer">
                  {t('tr.sourceLink')}
                </a>
              )}
              {r.responseSha256 && (
                <p>
                  {t('tr.hash')} · {r.responseSha256}
                </p>
              )}
            </li>
          )}
        />
        <SavedRecords
          label="hs.splits"
          rows={d.splits}
          render={(s) => (
            <li key={s.id}>
              <strong>
                {instruments.get(s.instrumentId) ?? s.instrumentId} ·{' '}
                {decimal(s.numerator)} : {decimal(s.denominator)}
              </strong>
              <p>
                {s.effectiveAtOriginal ?? s.effectiveAtUtc} ·{' '}
                {s.sourceReference}
              </p>
              <p>{s.id}</p>
            </li>
          )}
        />
        <details>
          <summary>{t('rp.calculation')}</summary>
          <p>
            {t('rp.savedId')} · {d.id}
          </p>
          {d.replayThroughUtc && (
            <p>
              {t('hs.asOf')} · {d.replayThroughUtc}
            </p>
          )}
          <p>
            {d.calculationVersion} · {d.yearPolicy} · {d.roundingPolicy}
          </p>
          <p>SHA-256 · {d.digest}</p>
        </details>
      </section>
    </>
  )
}
