import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import {
  readDividends,
  type DividendPayment,
  type Dividends,
} from '../api/dividends'
import {
  isPortfolioId,
  pageSize,
  readPortfolio,
  type Portfolio,
} from '../api/portfolios'
import { ApiRead } from '../components/api-read'
import { Pager } from './trading/controls'
import { useBalanceFormat } from './use-balance-format'
import './performance.css'

function Amounts({
  title,
  column,
  rows,
}: {
  title: string
  column: string
  rows: {
    key: string | number
    name: ReactNode
    detail?: string | null
    receivedUsd: string
    withheldUsd: string
  }[]
}) {
  const { t, usd } = useBalanceFormat()
  return (
    <div
      className="perf-scroll dividend-table"
      tabIndex={0}
      role="region"
      aria-label={title}
    >
      <table>
        <thead>
          <tr>
            <th scope="col">{column}</th>
            <th scope="col">{t('dv.received')}, USD</th>
            <th scope="col">{t('dv.withheld')}, USD</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <th scope="row">
                {row.name}
                {row.detail && <small>{row.detail}</small>}
              </th>
              <td>{usd(row.receivedUsd)}</td>
              <td>{usd(row.withheldUsd)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Known({ data, portfolio }: { data: Dividends; portfolio: Portfolio }) {
  const { t, day } = useBalanceFormat()
  return (
    <>
      <p className="perf-note">
        {data.knownThrough
          ? t('dv.through', { date: day(data.knownThrough) })
          : t('dv.unconfirmed')}{' '}
        {!portfolio.isArchived && (
          <Link to={'/portfolios/' + portfolio.id + '/cash/import'}>
            {t('ci.title')}
          </Link>
        )}
      </p>
      {data.knownFrom && (
        <p className="perf-warning">
          {t('dv.from', { date: day(data.knownFrom) })}
        </p>
      )}
    </>
  )
}

function Payments({ payments }: { payments: DividendPayment[] }) {
  const { t, day } = useBalanceFormat()
  const [page, setPage] = useState(1)
  const start = (page - 1) * pageSize
  const title = t('dv.payments', { total: payments.length })
  // The broker can cancel a dividend, or pay its tax back later.
  const special = ({ receivedUsd, withheldUsd }: DividendPayment) =>
    receivedUsd.startsWith('-')
      ? t('ci.cancelled')
      : withheldUsd === '-' + receivedUsd
        ? t('ci.refund')
        : ''
  return (
    <section className="portfolio-panel">
      <h2>{title}</h2>
      <Amounts
        title={title}
        column={t('dv.date')}
        rows={payments.slice(start, start + pageSize).map((row, index) => ({
          ...row,
          key: start + index,
          name: day(row.date),
          detail: [row.symbol, special(row)].filter(Boolean).join(' · '),
        }))}
      />
      <Pager page={page} totalCount={payments.length} onPage={setPage} />
    </section>
  )
}

function Overview({
  data,
  portfolio,
}: {
  data: Dividends
  portfolio: Portfolio
}) {
  const { t, usd } = useBalanceFormat()
  if (!data.payments.length)
    return (
      <p>
        {t('dv.none')}{' '}
        {!portfolio.isArchived && (
          <Link to={'/portfolios/' + portfolio.id + '/cash/import'}>
            {t('ci.title')}
          </Link>
        )}
      </p>
    )
  return (
    <>
      <section className="portfolio-panel">
        <h2>{t('dv.all')}</h2>
        <dl className="perf-metrics">
          <div>
            <dt>{t('dv.received')}</dt>
            <dd>{usd(data.total.receivedUsd)} USD</dd>
          </div>
          <div>
            <dt>{t('dv.withheld')}</dt>
            <dd>{usd(data.total.withheldUsd)} USD</dd>
          </div>
        </dl>
        <p className="perf-note">{t('dv.note')}</p>
        <Known data={data} portfolio={portfolio} />
      </section>
      <section className="portfolio-panel">
        <h2>{t('dv.years')}</h2>
        <Amounts
          title={t('dv.years')}
          column={t('dv.year')}
          rows={data.years.map((row) => ({
            ...row,
            key: row.year,
            name: row.year,
          }))}
        />
      </section>
      <section className="portfolio-panel">
        <h2>{t('dv.assets')}</h2>
        <Amounts
          title={t('dv.assets')}
          column={t('dv.asset')}
          rows={data.assets.map((row) => ({
            ...row,
            key: row.symbol ?? '',
            name: row.symbol ?? t('dv.noAsset'),
            detail: row.name,
          }))}
        />
      </section>
      <Payments payments={data.payments} />
    </>
  )
}

export function DividendsPage() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  return (
    <section className="page portfolio-page trade-workspace ledger-page performance">
      {isPortfolioId(id) ? (
        <ApiRead key={id} path={'/api/portfolios/' + id} parse={readPortfolio}>
          {(portfolio) => (
            <>
              <Link
                className="portfolio-back"
                to={'/portfolios/' + portfolio.id}
              >
                {portfolio.name}
              </Link>
              <h1>{t('dv.title')}</h1>
              {portfolio.isArchived && <p>{t('tr.archived')}</p>}
              <ApiRead
                path={'/api/portfolios/' + portfolio.id + '/dividends'}
                parse={readDividends}
              >
                {(data) => <Overview data={data} portfolio={portfolio} />}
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
