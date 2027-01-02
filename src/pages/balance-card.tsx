import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  balanceError,
  readBalances,
  validBalance,
  validLevel,
  type BalanceRow,
  type Balances,
  type BalanceSummary,
} from '../api/balances'
import { gapClass, unknownDays } from '../api/coverage'
import type { Portfolio } from '../api/portfolios'
import { displayDecimal, inputDecimal } from '../api/trading'
import { ApiRead } from '../components/api-read'
import { Button } from '../components/ui/button'
import { Field, Message } from './trading/controls'
import { useTradePost } from './trading/use-trade-post'
import { useBalanceFormat } from './use-balance-format'
import './performance.css'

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
  const { t, day } = useBalanceFormat()
  const { depositsKnownFrom: from, depositsKnownThrough: through } = data
  const first = data.records[0]!.date
  const last = data.records.at(-1)!.date
  const gap = through ? unknownDays(through, last) : Infinity
  const unknown = !through
    ? t('bl.noDeposits')
    : gap > 0
      ? t('bl.depositsThrough', { date: day(through) })
      : ''
  return (
    <>
      {unknown && (
        <p className={gapClass(gap)}>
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

export function BalanceMetrics({
  data,
  summary,
  portfolio,
}: {
  data: Balances
  summary: BalanceSummary
  portfolio: Portfolio
}) {
  const { t, day, usd, change } = useBalanceFormat()
  const metrics = [
    ['bl.portfolio', usd(summary.balanceUsd)],
    ['bl.sameMoney', usd(summary.indexBalanceUsd)],
    ['bl.difference', change(summary.differenceUsd)],
  ] as const
  return (
    <>
      <p className="perf-note">
        {day(data.records[0]!.date)} – {day(data.records.at(-1)!.date)}
      </p>
      <dl className="perf-metrics">
        {metrics.map(([label, value]) => (
          <div key={label}>
            <dt>{t(label)}</dt>
            <dd>{value} USD</dd>
          </div>
        ))}
      </dl>
      <DepositWarnings data={data} portfolio={portfolio} />
    </>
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

export function RecordForm({
  path,
  records,
  editing,
  onSaved,
  onCancel,
  intro,
  actions,
}: {
  path: string
  records: BalanceRow[]
  editing: BalanceRow | null
  onSaved: (data: Balances) => void
  onCancel?: () => void
  intro?: string
  actions?: ReactNode
}) {
  const { t, language, day, level: index } = useBalanceFormat()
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
      className="portfolio-panel balance-form"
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
      {intro && <p>{intro}</p>}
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
          {t('bl.unusual', {
            level: index(far.indexLevel),
            date: day(far.date),
          })}
        </p>
      )}
      <Message>{write.error}</Message>
      <div className="portfolio-actions">
        <Button type="submit" disabled={write.busy}>
          {t(write.busy ? 'pf.busy' : 'bl.save')}
        </Button>
        {onCancel && (
          <Button variant="secondary" disabled={write.busy} onClick={onCancel}>
            {t('pf.cancel')}
          </Button>
        )}
        {actions}
      </div>
    </form>
  )
}

function Card({
  portfolio,
  initial,
}: {
  portfolio: Portfolio
  initial: Balances
}) {
  const { t, day, usd } = useBalanceFormat()
  const [data, setData] = useState(initial)
  const [saved, setSaved] = useState(0)
  const page = '/portfolios/' + portfolio.id + '/balances'
  const last = data.records.at(-1)
  const intro = last
    ? t('bl.last', { date: day(last.date), balance: usd(last.balanceUsd) })
    : t('bl.howTo')
  return (
    <>
      {saved > 0 && (
        <p role="status" key={'saved' + saved}>
          {t('bl.saved')}
        </p>
      )}
      {last && (
        <section className="portfolio-panel" aria-labelledby="balance-result">
          <h2 id="balance-result">{t('bl.yourResult')}</h2>
          {data.summary ? (
            <BalanceMetrics
              data={data}
              summary={data.summary}
              portfolio={portfolio}
            />
          ) : (
            <p>{t('bl.more')}</p>
          )}
          <p className="perf-note">
            <Link to={page}>{t('bl.all')}</Link>
          </p>
        </section>
      )}
      {!portfolio.isArchived && (
        <RecordForm
          key={saved}
          path={'/api' + page}
          records={data.records}
          editing={null}
          intro={intro}
          onSaved={(next) => {
            setData(next)
            setSaved(saved + 1)
          }}
          actions={
            <Button variant="secondary" asChild>
              <Link to={page + '/import'}>{t('bi.title')}</Link>
            </Button>
          }
        />
      )}
    </>
  )
}

/** The result and the form on the portfolio page. */
export function BalanceCard({ portfolio }: { portfolio: Portfolio }) {
  return (
    <ApiRead
      path={'/api/portfolios/' + portfolio.id + '/balances'}
      parse={readBalances}
    >
      {(data) => <Card portfolio={portfolio} initial={data} />}
    </ApiRead>
  )
}
