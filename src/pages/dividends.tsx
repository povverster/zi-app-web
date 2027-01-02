import { useState, type ReactNode } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import {
  readDividends,
  type DividendAmounts,
  type DividendPayment,
  type Dividends,
} from '../api/dividends'
import {
  isPortfolioId,
  pageSize,
  readPortfolio,
  type Portfolio,
} from '../api/portfolios'
import { today } from '../api/periods'
import { yearPeriod } from '../api/tax-report'
import { ApiRead } from '../components/api-read'
import { PeriodBars } from '../components/period-bars'
import { PeriodMenu } from '../components/period-menu'
import { Tabs } from '../components/tabs'
import { usePeriodName } from '../components/use-period-name'
import { Pager } from './trading/controls'
import { MissingRates } from './trading/missing-rates'
import { useBalanceFormat } from './use-balance-format'
import { usePeriodChoice, type PeriodChoice } from './use-period-choice'
import './performance.css'

function Amounts({
  title,
  column,
  rows,
}: {
  title: string
  column: string
  rows: (DividendAmounts & {
    key: string | number
    name: ReactNode
    detail?: string | null
    rateToUah?: string | null
  })[]
}) {
  const { t, usd, rate } = useBalanceFormat()
  const withRate = rows.some((row) => row.rateToUah !== undefined)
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
            <th scope="col">{t('dv.beforeTax')}, USD</th>
            {withRate && <th scope="col">{t('dv.rate')}</th>}
            <th scope="col">{t('dv.beforeTax')}, UAH</th>
            <th scope="col">{t('dv.withheld')}, USD</th>
            <th scope="col">{t('dv.received')}, USD</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <th scope="row">
                {row.name}
                {row.detail && <small>{row.detail}</small>}
              </th>
              <td>{usd(row.beforeTaxUsd)}</td>
              {withRate && <td>{row.rateToUah ? rate(row.rateToUah) : '—'}</td>}
              <td>{row.beforeTaxUah ? usd(row.beforeTaxUah) : '—'}</td>
              <td>{usd(row.withheldUsd)}</td>
              <td>{usd(row.receivedUsd)}</td>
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
    <>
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
    </>
  )
}

function Overview({
  data,
  period,
  onPeriod,
  chosen,
  portfolio,
  tab,
  onTab,
}: PeriodChoice & {
  data: Dividends
  chosen: boolean
  portfolio: Portfolio
  tab: string
  onTab: (tab: string) => void
}) {
  const { t, usd } = useBalanceFormat()
  const name = usePeriodName()
  if (!data.periods.length)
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
  // The current year can be without dividends. The first period is the newest year that has some.
  if (!chosen && !data.payments.length)
    return <Navigate to={'?' + new URLSearchParams(data.periods[0])} replace />
  const { total } = data
  const metrics = [
    ['dv.beforeTax', usd(total.beforeTaxUsd) + ' USD'],
    [
      'dv.beforeTaxUah',
      total.beforeTaxUah ? usd(total.beforeTaxUah) + ' UAH' : '—',
    ],
    ['dv.withheld', usd(total.withheldUsd) + ' USD'],
    ['dv.received', usd(total.receivedUsd) + ' USD'],
  ] as const
  const tabs = [
    ...(data.years.length < 2
      ? []
      : [
          {
            id: 'years',
            label: t('dv.years'),
            content: (
              <Amounts
                title={t('dv.years')}
                column={t('dv.year')}
                rows={data.years.map((row) => ({
                  ...row,
                  key: row.year,
                  name: row.year,
                }))}
              />
            ),
          },
        ]),
    {
      id: 'assets',
      label: t('dv.assets'),
      content: (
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
      ),
    },
    {
      id: 'payments',
      label: t('dv.payments', { total: data.payments.length }),
      content: (
        <Payments
          key={period && period.from + period.to}
          payments={data.payments}
        />
      ),
    },
  ]
  return (
    <>
      <div className="dividend-period">
        <PeriodMenu
          recent
          value={period}
          periods={data.periods}
          onChange={onPeriod}
        />
      </div>
      <section className="portfolio-panel">
        <h2>
          {period ? t('dv.inPeriod', { period: name(period) }) : t('dv.all')}
        </h2>
        {data.payments.length ? (
          <>
            <dl className="perf-metrics dividend-metrics">
              {metrics.map(([label, value]) => (
                <div key={label}>
                  <dt>{t(label)}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            {data.bars.length > 1 && (
              <PeriodBars
                key={data.bars[0]!.from + data.bars.at(-1)!.to}
                label={t('dv.bars')}
                amount={t('dv.received')}
                bars={data.bars}
              />
            )}
            <p className="perf-note">
              {t('dv.note')}{' '}
              <a href="https://bank.gov.ua/ua/open-data">
                {t('tr.attribution')}
              </a>
            </p>
            <p className="perf-note">{t('dv.reports')}</p>
          </>
        ) : (
          <p>{t('dv.noneInPeriod')}</p>
        )}
        <Known data={data} portfolio={portfolio} />
      </section>
      {data.payments.length > 0 && (
        <>
          <p className="perf-note dividend-scroll">{t('dv.scroll')}</p>
          <section className="portfolio-panel">
            <Tabs label={t('dv.title')} tabs={tabs} open={tab} onOpen={onTab} />
          </section>
        </>
      )}
    </>
  )
}

function Workspace({ portfolio }: { portfolio: Portfolio }) {
  const { query, ...choice } = usePeriodChoice(
    yearPeriod(Number(today().slice(0, 4))),
  )
  const [refresh, setRefresh] = useState(0)
  // Another period opens on the same tab.
  const [tab, setTab] = useState('')
  return (
    <>
      <MissingRates
        kind="dividends"
        primary
        portfolioId={portfolio.id}
        onChange={() => setRefresh((count) => count + 1)}
      />
      <ApiRead
        path={'/api/portfolios/' + portfolio.id + '/dividends' + query}
        parse={readDividends}
        refresh={refresh}
      >
        {(data) => (
          <Overview
            {...choice}
            data={data}
            portfolio={portfolio}
            tab={tab}
            onTab={setTab}
          />
        )}
      </ApiRead>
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
              <Workspace portfolio={portfolio} />
            </>
          )}
        </ApiRead>
      ) : (
        <h1>{t('pf.missing')}</h1>
      )}
    </section>
  )
}
