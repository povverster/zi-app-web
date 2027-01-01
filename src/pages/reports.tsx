import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ApiRead } from '../components/api-read'
import { Button } from '../components/ui/button'
import { ReportDetail } from './report-detail'
import { ReportYear } from '../components/report-year'
import {
  isPortfolioId,
  pageSize,
  readPortfolio,
  type Portfolio,
} from '../api/portfolios'

import {
  rateBlockers,
  readDraft,
  reportError,
  reportPage,
} from '../api/reports'

import { Pager } from './trading/controls'
import { useTradePost } from './trading/use-trade-post'

function Generate({
  base,
  year,
  portfolioId,
  refreshHistory,
}: {
  base: string
  year: number
  portfolioId: string
  refreshHistory: () => void
}) {
  const { t } = useTranslation(),
    navigate = useNavigate()
  const write = useTradePost(reportError)
  const [blockers, setBlockers] = useState<ReturnType<typeof rateBlockers>>([])
  function generate() {
    setBlockers([])
    void write.post(
      '/api' + base,
      { taxYear: year },
      (raw) => {
        const draft = readDraft(raw)
        if (draft.portfolioId !== portfolioId || draft.taxYear !== year)
          throw new Error('Unexpected report')
        return draft
      },
      (draft) => navigate(base + '/' + draft.id),
      (e) => {
        setBlockers(rateBlockers(e))
        refreshHistory()
      },
    )
  }
  return (
    <>
      <Button onClick={generate} disabled={write.busy}>
        {t(write.busy ? 'rp.saving' : 'rp.generate')}
      </Button>
      {write.error && <p role="alert">{t(write.error)}</p>}
      {blockers.some((b) => b.status === 'Pending') && (
        <Link to={'/portfolios/' + portfolioId + '/trades'}>
          {t('nr.start')}
        </Link>
      )}
      {blockers.length > 0 && (
        <ul>
          {blockers.map((b) => (
            <li key={b.tradeId}>
              <Link to={'/portfolios/' + portfolioId + '/trades/' + b.tradeId}>
                {t('tr.' + b.status)} · {b.tradeId}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function History({ portfolio, base }: { portfolio: Portfolio; base: string }) {
  const { t, i18n } = useTranslation()
  const [params, setParams] = useSearchParams()
  const now = new Date().getUTCFullYear()
  const [revision, setRevision] = useState(0)
  const yearParam = params.get('year')
  const year = yearParam === null ? now - 1 : Number(yearParam)
  const page = Number(params.get('page') ?? 1)
  const all = params.get('all') === '1'
  const validYear = Number.isInteger(year) && year >= 2000 && year <= now
  const validPage =
    Number.isSafeInteger(page) && page >= 1 && page <= 2147483647
  function select(y: number, allYears: boolean, p: number) {
    setParams({
      year: String(y),
      ...(allYears ? { all: '1' } : {}),
      ...(p > 1 ? { page: String(p) } : {}),
    })
  }
  const path =
    '/api' +
    base +
    '?' +
    new URLSearchParams({
      ...(all ? {} : { taxYear: String(year) }),
      page: String(page),
      pageSize: String(pageSize),
    })
  return (
    <>
      <h1>{t('rp.title')}</h1>
      <div className="portfolio-actions">
        <Button variant="secondary" asChild>
          <Link to={'/portfolios/' + portfolio.id + '/configured-tax-reports'}>
            {t('tx.title')}
          </Link>
        </Button>
      </div>
      <section className="portfolio-panel ledger-filter">
        <ReportYear year={year} onChange={(y) => select(y, all, 1)} />
        <p>{t('rp.scope')}</p>
        {validYear ? (
          <Generate
            key={year}
            base={base}
            year={year}
            portfolioId={portfolio.id}
            refreshHistory={() => setRevision((n) => n + 1)}
          />
        ) : (
          <p role="alert">{t('rp.InvalidInput')}</p>
        )}
      </section>
      <section className="portfolio-panel">
        <h2>{t('rp.history')}</h2>
        <label className="portfolio-filter">
          <input
            type="checkbox"
            checked={all}
            onChange={(e) =>
              select(validYear ? year : now - 1, e.target.checked, 1)
            }
          />{' '}
          {t('rp.allYears')}
        </label>
        {!validPage ? (
          <Button
            variant="secondary"
            onClick={() => select(validYear ? year : now - 1, all, 1)}
          >
            {t('rp.firstPage')}
          </Button>
        ) : (
          (all || validYear) && (
            <ApiRead
              key={path + revision}
              path={path}
              parse={reportPage}
              errorKey={reportError}
              loadingKey="tr.loading"
            >
              {(rows) =>
                rows.items.some(
                  (r) =>
                    r.portfolioId !== portfolio.id ||
                    (!all && r.taxYear !== year),
                ) ? (
                  <p role="alert">{t('rp.missing')}</p>
                ) : (
                  <>
                    {rows.items.length === 0 && <p>{t('rp.empty')}</p>}
                    <ul className="trade-list">
                      {rows.items.map((r) => (
                        <li key={r.id}>
                          {r.status === 'Draft' ? (
                            <Link to={base + '/' + r.id}>
                              {t('rp.draftYear', { year: r.taxYear })} ·{' '}
                              <time dateTime={r.createdAtUtc}>
                                {new Date(r.createdAtUtc).toLocaleString(
                                  i18n.resolvedLanguage,
                                )}
                              </time>
                            </Link>
                          ) : (
                            <span>
                              {r.taxYear} · {t('rp.LegacySnapshotUnavailable')}
                            </span>
                          )}
                          <small>{r.id}</small>
                        </li>
                      ))}
                    </ul>
                    <Pager
                      page={rows.page}
                      totalCount={rows.totalCount}
                      onPage={(p) => select(year, all, p)}
                    />
                  </>
                )
              }
            </ApiRead>
          )
        )}
      </section>
    </>
  )
}

export function ReportsPage() {
  const { id = '', reportId } = useParams(),
    { t } = useTranslation()
  const base = '/portfolios/' + id + '/tax-reports'
  return (
    <section className="page portfolio-page trade-workspace ledger-page">
      {!isPortfolioId(id) ||
      (reportId !== undefined && !isPortfolioId(reportId)) ? (
        <h1>{t('rp.missing')}</h1>
      ) : (
        <ApiRead key={id} path={'/api/portfolios/' + id} parse={readPortfolio}>
          {(p) =>
            p.id !== id ? (
              <p role="alert">{t('rp.missing')}</p>
            ) : (
              <>
                <Link className="portfolio-back" to={'/portfolios/' + id}>
                  {p.name}
                </Link>
                {p.isArchived && <p>{t('pf.archived')}</p>}
                {reportId ? (
                  <ApiRead
                    key={reportId}
                    path={'/api' + base + '/' + reportId}
                    parse={readDraft}
                    errorKey={reportError}
                    loadingKey="tr.loading"
                  >
                    {(d) =>
                      d.id === reportId && d.portfolioId === id ? (
                        <ReportDetail draft={d} base={base} />
                      ) : (
                        <p role="alert">{t('rp.missing')}</p>
                      )
                    }
                  </ApiRead>
                ) : (
                  <History portfolio={p} base={base} />
                )}
              </>
            )
          }
        </ApiRead>
      )}
    </section>
  )
}
