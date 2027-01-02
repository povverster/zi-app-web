import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  balanceError,
  readBalances,
  validBalance,
  validLevel,
  type BalanceRow,
  type Balances,
} from '../api/balances'
import { gapClass, unknownDays } from '../api/coverage'
import { today, type Period } from '../api/periods'
import type { Portfolio } from '../api/portfolios'
import { displayDecimal, inputDecimal } from '../api/trading'
import { ApiRead } from '../components/api-read'
import { PeriodMenu } from '../components/period-menu'
import { Button } from '../components/ui/button'
import { Field, Message } from './trading/controls'
import { useTradePost } from './trading/use-trade-post'
import { useBalanceFormat } from './use-balance-format'
import { usePeriodChoice, type PeriodChoice } from './use-period-choice'
import './performance.css'

function DepositWarnings({
  data,
  summary,
  portfolio,
}: {
  data: Balances
  summary: Period
  portfolio: Portfolio
}) {
  const { t, day } = useBalanceFormat()
  const { depositsKnownFrom: from, depositsKnownThrough: through } = data
  const gap = through ? unknownDays(through, summary.to) : Infinity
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
      {from && summary.from < from && (
        <p className="perf-warning">
          {t('bl.depositsFrom', { date: day(from) })}
        </p>
      )}
    </>
  )
}

/** The result for the chosen period. */
export function BalanceMetrics({
  data,
  portfolio,
  period,
  onPeriod,
}: PeriodChoice & { data: Balances; portfolio: Portfolio }) {
  const { t, day, usd, change } = useBalanceFormat()
  const { summary } = data
  const menu = (
    <div className="balance-period">
      <PeriodMenu value={period} periods={data.periods} onChange={onPeriod} />
      {summary && (
        <p className="perf-note">
          {day(summary.from)} – {day(summary.to)}
        </p>
      )}
    </div>
  )
  if (!summary)
    return (
      <>
        {menu}
        <p>{t('bl.noResult')}</p>
      </>
    )
  const metrics = [
    ['bl.portfolio', usd(summary.balanceUsd)],
    ['bl.sameMoney', usd(summary.indexBalanceUsd)],
    ['bl.difference', change(summary.differenceUsd)],
  ] as const
  return (
    <>
      {menu}
      <dl className="perf-metrics">
        {metrics.map(([label, value]) => (
          <div key={label}>
            <dt>{t(label)}</dt>
            <dd>{value} USD</dd>
          </div>
        ))}
      </dl>
      <DepositWarnings data={data} summary={summary} portfolio={portfolio} />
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
  onSaved: () => void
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

/** The form on the portfolio page, and the result while there is no chart. */
export function BalanceCard({
  portfolio,
  result,
}: {
  portfolio: Portfolio
  result: boolean
}) {
  const { t, day, usd } = useBalanceFormat()
  const { query, ...choice } = usePeriodChoice()
  const [saved, setSaved] = useState(0)
  const page = '/portfolios/' + portfolio.id + '/balances'
  const intro = (last?: BalanceRow) =>
    last
      ? t('bl.last', { date: day(last.date), balance: usd(last.balanceUsd) })
      : t('bl.howTo')
  return (
    <>
      {saved > 0 && (
        <p role="status" key={'saved' + saved}>
          {t('bl.saved')}
        </p>
      )}
      <ApiRead
        path={'/api' + page + query}
        parse={readBalances}
        refresh={saved}
      >
        {(data) => (
          <>
            {result && data.records.length > 0 && (
              <section
                className="portfolio-panel"
                aria-labelledby="balance-result"
              >
                <h2 id="balance-result">{t('bl.yourResult')}</h2>
                {data.records.length > 1 ? (
                  <BalanceMetrics
                    {...choice}
                    data={data}
                    portfolio={portfolio}
                  />
                ) : (
                  <p>{t('bl.more')}</p>
                )}
                <p className="perf-note">
                  <Link to={page + query}>{t('bl.all')}</Link>
                </p>
              </section>
            )}
            {!portfolio.isArchived && (
              <RecordForm
                key={saved}
                path={'/api' + page}
                records={data.records}
                editing={null}
                intro={intro(data.records.at(-1))}
                onSaved={() => setSaved(saved + 1)}
                actions={
                  <>
                    <Button variant="secondary" asChild>
                      <Link to={page + '/import'}>{t('bi.title')}</Link>
                    </Button>
                    {!result && data.records.length > 0 && (
                      <span className="perf-note">
                        <Link to={page}>{t('bl.all')}</Link>
                      </span>
                    )}
                  </>
                }
              />
            )}
          </>
        )}
      </ApiRead>
    </>
  )
}
