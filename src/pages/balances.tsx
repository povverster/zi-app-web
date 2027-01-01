import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import {
  balanceError,
  readBalances,
  type BalanceRow,
  type Balances,
  type BalanceSummary,
} from '../api/balances'
import {
  isPortfolioId,
  pageSize,
  readPortfolio,
  type Portfolio,
} from '../api/portfolios'
import { ApiRead } from '../components/api-read'
import { AmountTable } from '../components/ledger-money'
import { Tabs } from '../components/tabs'
import { TypedConfirmation } from '../components/typed-confirmation'
import { Button } from '../components/ui/button'
import { BalanceMetrics, RecordForm } from './balance-card'
import { Message, Pager } from './trading/controls'
import { useTradePost } from './trading/use-trade-post'
import { useBalanceFormat } from './use-balance-format'
import './performance.css'

function Result({
  data,
  summary,
  portfolio,
}: {
  data: Balances
  summary: BalanceSummary
  portfolio: Portfolio
}) {
  const { t, usd, change, percent } = useBalanceFormat()
  const rows = [
    ['bl.start', usd(summary.startUsd), usd(summary.startUsd)],
    ['bl.deposits', usd(summary.depositsUsd), usd(summary.depositsUsd)],
    [
      'bl.contributed',
      usd(summary.contributedUsd),
      usd(summary.contributedUsd),
    ],
    ['bl.balance', usd(summary.balanceUsd), usd(summary.indexBalanceUsd)],
    ['bl.gain', change(summary.gainUsd), change(summary.indexGainUsd)],
    [
      'bl.gainPercent',
      percent(summary.gainPercent),
      percent(summary.indexGainPercent),
    ],
  ] as const
  return (
    <>
      <BalanceMetrics data={data} summary={summary} portfolio={portfolio} />
      <AmountTable caption={t('bl.details')}>
        <thead>
          <tr>
            <th scope="col">USD</th>
            <th scope="col">{t('bl.portfolio')}</th>
            <th scope="col">S&amp;P 500</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, own, index]) => (
            <tr key={label}>
              <th scope="row">{t(label)}</th>
              <td>{own}</td>
              <td>{index}</td>
            </tr>
          ))}
        </tbody>
      </AmountTable>
      <p className="perf-note">
        {t('bl.indexChange', { percent: percent(summary.indexChangePercent) })}{' '}
        {t('bl.method')}
      </p>
    </>
  )
}

function DeleteRecord({
  path,
  row,
  onDeleted,
}: {
  path: string
  row: BalanceRow
  onDeleted: (data: Balances) => void
}) {
  const { t, day, usd, level } = useBalanceFormat()
  const write = useTradePost(balanceError)
  const [open, setOpen] = useState(false)
  return (
    <section
      className="portfolio-panel danger-zone"
      aria-labelledby="danger-title"
    >
      <h2 id="danger-title">{t('acct.danger')}</h2>
      <p className="danger-warning">
        {t('bl.deleteHelp', {
          date: day(row.date),
          balance: usd(row.balanceUsd),
          level: level(row.indexLevel),
        })}
      </p>
      {open ? (
        <TypedConfirmation
          action={t('bl.delete')}
          prompt={t('acct.typeName', { name: t('bl.deletePhrase') })}
          expected={t('bl.deletePhrase')}
          busy={write.busy}
          onCancel={() => {
            write.setError('')
            setOpen(false)
          }}
          onConfirm={() =>
            void write.post(
              path + '/' + row.date + '/delete',
              undefined,
              readBalances,
              onDeleted,
            )
          }
        />
      ) : (
        <Button variant="dangerOutline" onClick={() => setOpen(true)}>
          {t('bl.delete')}
        </Button>
      )}
      <Message>{write.error}</Message>
    </section>
  )
}

function Records({
  records,
  onSelect,
}: {
  records: BalanceRow[]
  onSelect?: (row: BalanceRow) => void
}) {
  const { t, day, usd, change, level } = useBalanceFormat()
  const [page, setPage] = useState(1)
  const shown = Math.min(page, Math.ceil(records.length / pageSize))
  const start = (shown - 1) * pageSize
  return (
    <>
      {onSelect && <p className="perf-note">{t('bl.recordsHelp')}</p>}
      <div
        className="perf-scroll"
        tabIndex={0}
        role="region"
        aria-label={t('bl.records', { total: records.length })}
      >
        <table>
          <thead>
            <tr>
              {[
                'date',
                'balance',
                'sameMoney',
                'difference',
                'deposits',
                'level',
              ].map((column) => (
                <th scope="col" key={column}>
                  {t('bl.' + column)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...records]
              .reverse()
              .slice(start, start + pageSize)
              .map((row) => (
                <tr key={row.date}>
                  <th scope="row">
                    {onSelect ? (
                      <button
                        type="button"
                        aria-label={t('bl.edit', { date: day(row.date) })}
                        onClick={() => onSelect(row)}
                      >
                        {day(row.date)}
                      </button>
                    ) : (
                      day(row.date)
                    )}
                  </th>
                  <td>{usd(row.balanceUsd)}</td>
                  <td>{usd(row.indexBalanceUsd)}</td>
                  <td>{change(row.differenceUsd)}</td>
                  <td>{usd(row.depositsUsd)}</td>
                  <td>{level(row.indexLevel)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <Pager page={shown} totalCount={records.length} onPage={setPage} />
    </>
  )
}

export function BalanceWorkspace({
  portfolio,
  initial,
}: {
  portfolio: Portfolio
  initial: Balances
}) {
  const { t } = useTranslation()
  const [data, setData] = useState(initial)
  const [editing, setEditing] = useState<BalanceRow | null>(null)
  const [done, setDone] = useState<{ count: number; text: string } | null>(null)
  const [tab, setTab] = useState('')
  const path = '/api/portfolios/' + portfolio.id + '/balances'
  const changed = (text: string) => (next: Balances) => {
    setData(next)
    setEditing(null)
    setDone({ count: (done?.count ?? 0) + 1, text })
  }
  if (editing)
    return (
      <>
        <RecordForm
          key={editing.date}
          path={path}
          records={data.records}
          editing={editing}
          onSaved={changed('bl.saved')}
          onCancel={() => setEditing(null)}
        />
        <DeleteRecord
          path={path}
          row={editing}
          onDeleted={changed('bl.deleted')}
        />
      </>
    )
  return (
    <>
      {portfolio.isArchived && <p>{t('tr.archived')}</p>}
      {done && (
        <p role="status" key={done.count}>
          {t(done.text)}
        </p>
      )}
      {!data.summary && (
        <p>
          {t(data.records.length ? 'bl.more' : 'bl.none')}{' '}
          {!portfolio.isArchived && (
            <Link to={'/portfolios/' + portfolio.id}>{t('bl.add')}</Link>
          )}
        </p>
      )}
      {data.records.length > 0 && (
        <section className="portfolio-panel">
          <Tabs
            label={t('bl.title')}
            open={tab}
            onOpen={setTab}
            tabs={[
              ...(data.summary
                ? [
                    {
                      id: 'result',
                      label: t('bl.yourResult'),
                      content: (
                        <Result
                          data={data}
                          summary={data.summary}
                          portfolio={portfolio}
                        />
                      ),
                    },
                  ]
                : []),
              {
                id: 'records',
                label: t('bl.records', { total: data.records.length }),
                content: (
                  <Records
                    records={data.records}
                    onSelect={
                      portfolio.isArchived
                        ? undefined
                        : (row) => {
                            setDone(null)
                            setEditing(row)
                          }
                    }
                  />
                ),
              },
            ]}
          />
        </section>
      )}
    </>
  )
}

export function BalancesPage() {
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
              <h1>{t('bl.title')}</h1>
              <ApiRead
                path={'/api/portfolios/' + portfolio.id + '/balances'}
                parse={readBalances}
              >
                {(data) => (
                  <BalanceWorkspace portfolio={portfolio} initial={data} />
                )}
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
