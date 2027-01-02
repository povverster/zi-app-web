import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import {
  balanceError,
  readBalances,
  type BalanceRow,
  type Balances,
} from '../api/balances'
import { isPortfolioId, readPortfolio, type Portfolio } from '../api/portfolios'
import { periodsWith, type Period } from '../api/periods'
import { ApiRead } from '../components/api-read'
import { BackLink } from '../components/back-link'
import { AmountTable } from '../components/ledger-money'
import { PeriodMenu } from '../components/period-menu'
import { Tabs } from '../components/tabs'
import { TypedConfirmation } from '../components/typed-confirmation'
import { Button } from '../components/ui/button'
import { BalanceMetrics, RecordForm } from './balance-card'
import { Message } from './trading/controls'
import { useTradePost } from './trading/use-trade-post'
import { useBalanceFormat } from './use-balance-format'
import { usePeriodChoice, type PeriodChoice } from './use-period-choice'
import { firstPage, rowsOf } from '../api/paging'
import { Pager } from '../components/pager'
import './performance.css'

function Result(
  props: PeriodChoice & { data: Balances; portfolio: Portfolio },
) {
  const { t, usd, change, percent } = useBalanceFormat()
  const { summary } = props.data
  if (!summary) return <BalanceMetrics {...props} />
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
      <BalanceMetrics {...props} />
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
  onDeleted: () => void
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

const inPeriod = (records: BalanceRow[], period: Period | null) =>
  period
    ? records.filter((row) => row.date >= period.from && row.date <= period.to)
    : records

function Records({
  all,
  period,
  onPeriod,
  onSelect,
}: PeriodChoice & {
  all: BalanceRow[]
  onSelect?: (row: BalanceRow) => void
}) {
  const { t, day, usd, change, level } = useBalanceFormat()
  const [paging, setPaging] = useState(firstPage)
  const records = inPeriod(all, period)
  // A deleted record can leave the last page empty.
  const shown = {
    ...paging,
    page: Math.min(paging.page, Math.ceil(records.length / paging.size)),
  }
  // An address can have a period without records.
  const menu = (all.length > 1 || period) && (
    <div className="balance-period">
      <PeriodMenu
        value={period}
        periods={periodsWith(all.map((row) => row.date))}
        onChange={(next) => {
          setPaging({ ...paging, page: 1 })
          onPeriod(next)
        }}
      />
    </div>
  )
  if (!records.length)
    return (
      <>
        {menu}
        <p>{t('pd.none')}</p>
      </>
    )
  return (
    <>
      {menu}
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
            {rowsOf([...records].reverse(), shown).map((row) => (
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
      <Pager {...shown} totalCount={records.length} onPaging={setPaging} />
    </>
  )
}

function BalanceWorkspace({
  portfolio,
  data,
  onChanged,
  ...choice
}: PeriodChoice & {
  portfolio: Portfolio
  data: Balances
  onChanged: () => void
}) {
  const { t } = useTranslation()
  const [editing, setEditing] = useState<BalanceRow | null>(null)
  const [done, setDone] = useState<{ count: number; text: string } | null>(null)
  const [tab, setTab] = useState('')
  const path = '/api/portfolios/' + portfolio.id + '/balances'
  const changed = (text: string) => () => {
    onChanged()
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
      {data.records.length < 2 && (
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
              ...(data.records.length > 1
                ? [
                    {
                      id: 'result',
                      label: t('bl.yourResult'),
                      content: (
                        <Result {...choice} data={data} portfolio={portfolio} />
                      ),
                    },
                  ]
                : []),
              {
                id: 'records',
                label: t('bl.records', {
                  total: inPeriod(data.records, choice.period).length,
                }),
                content: (
                  <Records
                    {...choice}
                    all={data.records}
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

function Comparison({ portfolio }: { portfolio: Portfolio }) {
  const { t } = useTranslation()
  const { query, ...choice } = usePeriodChoice()
  const [changes, setChanges] = useState(0)
  const base = '/portfolios/' + portfolio.id
  return (
    <>
      <BackLink to={base + query}>{portfolio.name}</BackLink>
      <h1>{t('bl.title')}</h1>
      <ApiRead
        path={'/api' + base + '/balances' + query}
        parse={readBalances}
        refresh={changes}
      >
        {(data) => (
          <BalanceWorkspace
            {...choice}
            portfolio={portfolio}
            data={data}
            onChanged={() => setChanges((n) => n + 1)}
          />
        )}
      </ApiRead>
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
          {(portfolio) => <Comparison portfolio={portfolio} />}
        </ApiRead>
      ) : (
        <h1>{t('pf.missing')}</h1>
      )}
    </section>
  )
}
