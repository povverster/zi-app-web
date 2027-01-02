// Temporary: moves records from the owner's old Excel workbook, then goes away.
// To remove it, delete this file, api/balance-workbook.ts,
// i18n/balance-import-resources.ts and their tests, then the route in
// app/app.tsx and the 'bi.title' link in pages/balance-card.tsx.
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { balanceError, readBalances, type Balances } from '../api/balances'
import { readBalanceWorkbook, type WorkbookRow } from '../api/balance-workbook'
import { ApiError, writeApiJson } from '../api/client'
import { isPortfolioId, readPortfolio, type Portfolio } from '../api/portfolios'
import { ApiRead } from '../components/api-read'
import { BackLink } from '../components/back-link'
import { Button } from '../components/ui/button'
import { Field, Message } from './trading/controls'
import { useBalanceFormat } from './use-balance-format'
import './performance.css'

const largestFile = 2 * 1024 * 1024

function Import({
  portfolio,
  initial,
}: {
  portfolio: Portfolio
  initial: Balances
}) {
  const { t, day, usd, level } = useBalanceFormat()
  const home = '/portfolios/' + portfolio.id
  const [known, setKnown] = useState(
    () => new Set(initial.records.map((row) => row.date)),
  )
  const [rows, setRows] = useState<WorkbookRow[]>([])
  const [badRow, setBadRow] = useState(0)
  const [error, setError] = useState('')
  const [added, setAdded] = useState(0)
  const [progress, setProgress] = useState<[done: number, total: number]>()
  const [finished, setFinished] = useState(false)
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])
  const fresh = rows.filter((row) => !known.has(row.date))

  async function choose(file: File | undefined) {
    setRows([])
    setBadRow(0)
    setError('')
    if (!file) return
    try {
      if (file.size > largestFile) throw new Error('Too large')
      const result = await readBalanceWorkbook(await file.arrayBuffer())
      if ('badRow' in result) setBadRow(result.badRow)
      else setRows(result.rows)
    } catch {
      setError('bi.unreadable')
    }
  }
  async function add() {
    if (pending.current) return
    const request = new AbortController()
    pending.current = request
    setError('')
    const saved = new Set(known)
    let count = 0
    try {
      for (const row of fresh) {
        setProgress([count, fresh.length])
        try {
          readBalances(
            await writeApiJson('POST', '/api' + home + '/balances', row, {
              signal: request.signal,
            }),
          )
          count++
        } catch (failure) {
          // Saved by an earlier attempt whose answer was lost.
          if (!(failure instanceof ApiError && failure.code === 'DateTaken'))
            throw failure
        }
        saved.add(row.date)
      }
      if (!request.signal.aborted) setFinished(true)
    } catch (failure) {
      if (!request.signal.aborted) setError(balanceError(failure))
    } finally {
      pending.current = null
      if (!request.signal.aborted) {
        setKnown(saved)
        setAdded(added + count)
        setProgress(undefined)
      }
    }
  }

  if (portfolio.isArchived) return <p>{t('tr.archived')}</p>
  if (finished)
    return (
      <div className="portfolio-panel">
        <h2 role="status">{t('bi.done', { total: added })}</h2>
        <div className="portfolio-actions">
          <Button asChild>
            <Link to={home}>{t('ci.done')}</Link>
          </Button>
        </div>
      </div>
    )
  return (
    <>
      <p className="intro-copy">{t('bi.intro')}</p>
      <div className="portfolio-panel trade-form">
        <div className="form-fields">
          <Field
            label="bi.file"
            type="file"
            accept=".xlsx"
            disabled={!!progress}
            onChange={(event) => void choose(event.target.files?.[0])}
          />
        </div>
        <Message>{error}</Message>
        {badRow > 0 && <p role="alert">{t('bi.badRow', { row: badRow })}</p>}
        {error && added > 0 && <p>{t('bi.stopped', { total: added })}</p>}
      </div>
      {rows.length > 0 && (
        <section className="portfolio-panel">
          <h2 role="status">
            {t('bi.found', {
              fresh: fresh.length,
              known: rows.length - fresh.length,
            })}
          </h2>
          {fresh.length > 0 && (
            <div className="portfolio-actions">
              <Button disabled={!!progress} onClick={() => void add()}>
                {progress
                  ? t('bi.adding', { done: progress[0], total: progress[1] })
                  : t('bi.add', { total: fresh.length })}
              </Button>
            </div>
          )}
          <div
            className="perf-scroll"
            tabIndex={0}
            role="region"
            aria-label={t('bl.records', { total: rows.length })}
          >
            <table>
              <thead>
                <tr>
                  <th scope="col">{t('bl.date')}</th>
                  <th scope="col">{t('bl.balance')}</th>
                  <th scope="col">{t('bl.level')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.date}>
                    <th scope="row">
                      {day(row.date)}
                      {known.has(row.date) && (
                        <p className="perf-note">{t('bi.known')}</p>
                      )}
                    </th>
                    <td>{usd(row.balanceUsd)}</td>
                    <td>{level(row.indexLevel)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  )
}

export function BalanceImportPage() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  return (
    <section className="page portfolio-page trade-workspace ledger-page performance">
      {isPortfolioId(id) ? (
        <ApiRead key={id} path={'/api/portfolios/' + id} parse={readPortfolio}>
          {(portfolio) => (
            <>
              <BackLink to={'/portfolios/' + portfolio.id}>
                {portfolio.name}
              </BackLink>
              <h1>{t('bi.title')}</h1>
              <ApiRead
                path={'/api/portfolios/' + portfolio.id + '/balances'}
                parse={readBalances}
              >
                {(data) => <Import portfolio={portfolio} initial={data} />}
              </ApiRead>
            </>
          )}
        </ApiRead>
      ) : (
        <h1>{t('pf.missing')}</h1>
      )}
    </section>
  )
}
