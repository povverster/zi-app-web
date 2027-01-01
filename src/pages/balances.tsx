import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import {
  balanceError,
  readBalances,
  validBalance,
  validLevel,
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
import { displayDecimal, inputDecimal } from '../api/trading'
import { ApiRead } from '../components/api-read'
import { AmountTable } from '../components/ledger-money'
import { TypedConfirmation } from '../components/typed-confirmation'
import { Button } from '../components/ui/button'
import { Field, Message, Pager } from './trading/controls'
import { useTradePost } from './trading/use-trade-post'
import './performance.css'

function useFormat() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage
  const date = new Intl.DateTimeFormat(language, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  })
  return {
    t,
    language,
    day: (value: string) => date.format(new Date(value)),
    num: (value: string | null, suffix = '') =>
      value === null ? '—' : displayDecimal(value, language) + suffix,
  }
}
function today() {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

function DepositWarnings({
  data,
  portfolio,
}: {
  data: Balances
  portfolio: Portfolio
}) {
  const { t, day } = useFormat()
  const { depositsKnownFrom: from, depositsKnownThrough: through } = data
  const first = data.records[0]!.date
  const last = data.records.at(-1)!.date
  const unknown = !through
    ? t('bl.noDeposits')
    : last > through
      ? t('bl.depositsThrough', { date: day(through) })
      : ''
  return (
    <>
      {unknown && (
        <p className="perf-warning">
          {unknown}{' '}
          {!portfolio.isArchived && (
            <Link to={'/portfolios/' + portfolio.id + '/cash/import'}>
              {t('ci.title')}
            </Link>
          )}
        </p>
      )}
      {from && first < from && (
        <p className="perf-warning">
          {t('bl.depositsFrom', { date: day(from) })}
        </p>
      )}
    </>
  )
}

function Result({
  data,
  summary,
  portfolio,
}: {
  data: Balances
  summary: BalanceSummary
  portfolio: Portfolio
}) {
  const { t, day, num } = useFormat()
  const metrics = [
    ['bl.portfolio', summary.balanceUsd],
    ['bl.sameMoney', summary.indexBalanceUsd],
    ['bl.difference', summary.differenceUsd],
  ] as const
  const rows = [
    ['bl.start', num(summary.startUsd), num(summary.startUsd)],
    ['bl.deposits', num(summary.depositsUsd), num(summary.depositsUsd)],
    [
      'bl.contributed',
      num(summary.contributedUsd),
      num(summary.contributedUsd),
    ],
    ['bl.balance', num(summary.balanceUsd), num(summary.indexBalanceUsd)],
    ['bl.gain', num(summary.gainUsd), num(summary.indexGainUsd)],
    [
      'bl.gainPercent',
      num(summary.gainPercent, '%'),
      num(summary.indexGainPercent, '%'),
    ],
  ] as const
  return (
    <section className="portfolio-panel">
      <h2>
        {t('bl.result', {
          from: day(data.records[0]!.date),
          to: day(data.records.at(-1)!.date),
        })}
      </h2>
      <dl className="perf-metrics">
        {metrics.map(([label, value]) => (
          <div key={label}>
            <dt>{t(label)}</dt>
            <dd>{num(value, ' USD')}</dd>
          </div>
        ))}
      </dl>
      <DepositWarnings data={data} portfolio={portfolio} />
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
        {t('bl.indexChange', { percent: num(summary.indexChangePercent) })}{' '}
        {t('bl.method')}
      </p>
    </section>
  )
}

/** Levels this far from the nearest record are possible, but usually a typing mistake. */
function unusual(level: string, date: string, records: BalanceRow[]) {
  if (!validLevel(level)) return null
  const distance = (row: BalanceRow) =>
    Math.abs(Date.parse(row.date) - Date.parse(date))
  const nearest = records
    .filter((row) => row.date !== date)
    .reduce<BalanceRow | null>(
      (best, row) => (best && distance(best) <= distance(row) ? best : row),
      null,
    )
  if (!nearest) return null
  const ratio = Number(level) / Number(nearest.indexLevel)
  return ratio < 0.7 || ratio > 1.4 ? nearest : null
}

function RecordForm({
  path,
  records,
  editing,
  onSaved,
  onCancel,
}: {
  path: string
  records: BalanceRow[]
  editing: BalanceRow | null
  onSaved: (data: Balances) => void
  onCancel: () => void
}) {
  const { t, language, day, num } = useFormat()
  const write = useTradePost(balanceError, editing ? 'PUT' : 'POST')
  const [date, setDate] = useState(editing?.date ?? today())
  const [balance, setBalance] = useState(
    displayDecimal(editing?.balanceUsd ?? '', language),
  )
  const [level, setLevel] = useState(
    displayDecimal(editing?.indexLevel ?? '', language),
  )
  // Numbers copied from a website often have spaces between the thousands.
  const plain = (value: string) =>
    inputDecimal(value.replace(/\s/g, ''), language)
  const far = unusual(plain(level), date, records)
  return (
    <form
      className="portfolio-panel trade-form"
      aria-labelledby="balance-form"
      aria-busy={write.busy}
      onSubmit={(event) => {
        event.preventDefault()
        const values = { balanceUsd: plain(balance), indexLevel: plain(level) }
        if (!validBalance(values.balanceUsd) || !validLevel(values.indexLevel))
          return write.setError('bl.invalid')
        void write.post(
          editing ? path + '/' + editing.date : path,
          editing ? values : { date, ...values },
          readBalances,
          onSaved,
        )
      }}
    >
      <h2 id="balance-form">
        {editing ? t('bl.edit', { date: day(editing.date) }) : t('bl.add')}
      </h2>
      <div className="perf-inputs">
        {!editing && (
          <Field
            label="bl.date"
            type="date"
            required
            min="2000-01-01"
            max={today()}
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        )}
        <Field
          label="bl.balanceUsd"
          inputMode="decimal"
          autoComplete="off"
          required
          autoFocus={!!editing}
          maxLength={24}
          aria-describedby="balance-help"
          value={balance}
          onChange={(event) => setBalance(event.target.value)}
        />
        <Field
          label="bl.level"
          inputMode="decimal"
          autoComplete="off"
          required
          maxLength={24}
          aria-describedby="balance-help"
          value={level}
          onChange={(event) => setLevel(event.target.value)}
        />
      </div>
      <p id="balance-help" className="form-help">
        {t('bl.help')}
      </p>
      {far && (
        <p role="status" className="perf-warning">
          {t('bl.unusual', { level: num(far.indexLevel), date: day(far.date) })}
        </p>
      )}
      <Message>{write.error}</Message>
      <div className="portfolio-actions">
        <Button type="submit" disabled={write.busy}>
          {t(write.busy ? 'pf.busy' : 'bl.save')}
        </Button>
        {editing && (
          <Button variant="secondary" disabled={write.busy} onClick={onCancel}>
            {t('pf.cancel')}
          </Button>
        )}
      </div>
    </form>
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
  const { t, day, num } = useFormat()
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
          balance: num(row.balanceUsd),
          level: num(row.indexLevel),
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
  const { t, day, num } = useFormat()
  const [page, setPage] = useState(1)
  const shown = Math.min(page, Math.ceil(records.length / pageSize))
  const start = (shown - 1) * pageSize
  return (
    <section className="portfolio-panel">
      <h2>{t('bl.records', { total: records.length })}</h2>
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
                  <td>{num(row.balanceUsd)}</td>
                  <td>{num(row.indexBalanceUsd)}</td>
                  <td>{num(row.differenceUsd)}</td>
                  <td>{num(row.depositsUsd)}</td>
                  <td>{num(row.indexLevel)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <Pager page={shown} totalCount={records.length} onPage={setPage} />
    </section>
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
  const path = '/api/portfolios/' + portfolio.id + '/balances'
  const changed = (text: string) => (next: Balances) => {
    setData(next)
    setEditing(null)
    setDone({ count: (done?.count ?? 0) + 1, text })
  }
  return (
    <>
      <p className="intro-copy">{t('bl.intro')}</p>
      {portfolio.isArchived && <p>{t('tr.archived')}</p>}
      {done && (
        <p role="status" key={done.count}>
          {t(done.text)}
        </p>
      )}
      {data.summary && !editing && (
        <Result data={data} summary={data.summary} portfolio={portfolio} />
      )}
      {!portfolio.isArchived && (
        <RecordForm
          key={(editing?.date ?? 'new') + (done?.count ?? 0)}
          path={path}
          records={data.records}
          editing={editing}
          onSaved={changed('bl.saved')}
          onCancel={() => setEditing(null)}
        />
      )}
      {editing ? (
        <DeleteRecord
          path={path}
          row={editing}
          onDeleted={changed('bl.deleted')}
        />
      ) : (
        <>
          {data.records.length === 1 && <p>{t('bl.more')}</p>}
          {data.records.length > 0 && (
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
          )}
        </>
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
