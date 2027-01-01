import { useState, type PointerEvent } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Wallet, ArrowLeft } from 'lucide-react'
import { Button } from '../components/ui/button'
import { ApiRead } from '../components/api-read'
import { moneyReader } from '../components/amounts'
import {
  isPortfolioId,
  readPortfolio,
  type Portfolio,
  pageSize,
} from '../api/portfolios'
import {
  readPerformance,
  performanceError,
  type Point,
} from '../api/performance'
import { Field, Pager } from './trading/controls'
import { CashEditor } from './performance-cash'
import './performance.css'

const modes = ['compare', 'portfolio', 'value'] as const
type Mode = (typeof modes)[number]
function series(p: Point, mode: Mode) {
  if (mode === 'compare')
    return [p.comparison?.portfolioPercent, p.comparison?.benchmarkPercent]
  return [mode === 'value' ? p.valueUsd : p.portfolioPercent]
}
function anchor(p: Point, mode: Mode) {
  if (mode === 'compare') return p.comparison?.since
  return mode === 'portfolio' ? p.portfolioSince : null
}
function useFormat() {
  const { i18n } = useTranslation()
  const locale = i18n.resolvedLanguage
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  })
  const money = moneyReader(locale)
  return {
    day: (s: string) => date.format(new Date(s)),
    num: (v: string | null | undefined, suffix = '') =>
      v == null ? '—' : money(v) + suffix,
  }
}

function Plot({
  points,
  mode,
  index,
  select,
}: {
  points: Point[]
  mode: Mode
  index: number
  select: (i: number) => void
}) {
  const { t, i18n } = useTranslation()
  const { day } = useFormat()
  // Only chart coordinates use floating-point numbers. Readouts use the API strings.
  const rows = points.map((p) => series(p, mode))
  const values = rows
    .flat()
    .filter((v) => v != null)
    .map(Number)
  if (!values.length)
    return (
      <p role="status" className="perf-note">
        {t('perf.unavailable')}
      </p>
    )
  const low = Math.min(...values),
    high = Math.max(...values)
  const padding = (high - low) * 0.08 || Math.max(1, Math.abs(high) * 0.01)
  const min = low - padding,
    max = high + padding
  const x = (i: number) =>
    points.length === 1 ? 500 : (i * 1000) / (points.length - 1)
  const y = (n: number) => (200 * (max - n)) / (max - min)
  const tick = new Intl.NumberFormat(i18n.resolvedLanguage, {
    maximumSignificantDigits: 5,
  })
  const selected = points[index]!
  function selectAt(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    if (!box.width) return
    const ratio = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width))
    select(Math.round(ratio * (points.length - 1)))
  }
  return (
    <div className="perf-plot">
      <div className="perf-lines">
        {[0, 1, 2, 3, 4].map((i) => (
          <div className="perf-grid" key={i} style={{ top: i * 25 + '%' }}>
            <span>
              {tick.format(max - ((max - min) * i) / 4)}
              {mode === 'value' ? '' : '%'}
            </span>
          </div>
        ))}
        <svg
          aria-hidden="true"
          viewBox="0 0 1000 200"
          preserveAspectRatio="none"
          onPointerMove={selectAt}
          onPointerDown={selectAt}
        >
          {rows[0]!.map((_, column) => {
            const commands = rows.map((row, i) => {
              const v = row[column]
              if (v == null) return ''
              const connected =
                i > 0 &&
                rows[i - 1]![column] != null &&
                anchor(points[i - 1]!, mode) === anchor(points[i]!, mode)
              return (
                (connected ? 'L' : 'M') +
                x(i) +
                ' ' +
                y(Number(v)) +
                (connected ? '' : 'l0 0')
              )
            })
            return (
              <path
                key={column}
                d={commands.join(' ')}
                fill="none"
                vectorEffect="non-scaling-stroke"
                stroke={`var(--series-${column ? 1 : 0})`}
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={column ? '7 6' : undefined}
              />
            )
          })}
        </svg>
        <div className="perf-cursor" style={{ left: x(index) / 10 + '%' }} />
        {rows[index]!.map(
          (v, i) =>
            v != null && (
              <span
                className="perf-dot"
                key={i}
                style={{
                  left: x(index) / 10 + '%',
                  top: y(Number(v)) / 2 + '%',
                  background: `var(--series-${i ? 1 : 0})`,
                }}
              />
            ),
        )}
      </div>
      <div className="perf-axis">
        <span>{day(points[0]!.date)}</span>
        {points.length > 1 && <span>{day(points.at(-1)!.date)}</span>}
      </div>
      {points.length > 1 && (
        <input
          type="range"
          aria-label={t('perf.session')}
          aria-valuetext={day(selected.date)}
          value={index}
          min={0}
          max={points.length - 1}
          onChange={(e) => select(e.target.valueAsNumber)}
        />
      )}
    </div>
  )
}

function Sessions({
  points,
  index,
  select,
}: {
  points: Point[]
  index: number
  select: (i: number) => void
}) {
  const { t } = useTranslation()
  const { day, num } = useFormat()
  const [cash, setCash] = useState(false)
  const page = Math.floor(index / pageSize) + 1
  const start = (page - 1) * pageSize
  const columns = cash
    ? ['cash', 'securities', 'value', 'Deposit', 'Withdrawal', 'NetDividend']
    : ['daily', 'portfolio', 'since', 'common', 'index', 'spread']
  return (
    <section className="portfolio-panel">
      <div className="portfolio-toolbar">
        <h2>{t('perf.sessions')}</h2>
        <Button variant="secondary" onClick={() => setCash(!cash)}>
          {t(cash ? 'perf.compare' : 'perf.cashTable')}
        </Button>
      </div>
      <div
        className="perf-scroll"
        tabIndex={0}
        role="region"
        aria-label={t('perf.sessions')}
      >
        <table>
          <caption>{t(cash ? 'perf.cashTable' : 'perf.compare')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('perf.date')}</th>
              {columns.map((c) => (
                <th scope="col" key={c}>
                  {t('perf.' + c)}
                </th>
              ))}
              <th scope="col">{t('perf.gaps')}</th>
            </tr>
          </thead>
          <tbody>
            {points.slice(start, start + pageSize).map((p, i) => {
              const c = p.comparison
              const cells = cash
                ? [
                    p.cashUsd,
                    p.securitiesUsd,
                    p.valueUsd,
                    p.depositsUsd,
                    p.withdrawalsUsd,
                    p.netDividendsUsd,
                  ].map((v) => num(v))
                : [
                    num(p.dailyPercent, '%'),
                    num(p.portfolioPercent, '%') +
                      (p.portfolioSince ? ' · ' + day(p.portfolioSince) : ''),
                    c ? day(c.since) : '—',
                    num(c?.portfolioPercent, '%'),
                    num(c?.benchmarkPercent, '%'),
                    num(c?.spreadPercentagePoints),
                  ]
              return (
                <tr
                  key={p.date}
                  aria-current={index === start + i ? 'true' : undefined}
                >
                  <th scope="row">
                    <button type="button" onClick={() => select(start + i)}>
                      {day(p.date)}
                    </button>
                  </th>
                  {cells.map((cell, n) => (
                    <td key={columns[n]}>{cell}</td>
                  ))}
                  <td>
                    {p.gaps.map((g) => t('perf.' + g)).join(' · ') || '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <Pager
        page={page}
        totalCount={points.length}
        onPage={(n) => select((n - 1) * pageSize)}
      />
    </section>
  )
}

function Dashboard({ points }: { points: Point[] }) {
  const { t } = useTranslation()
  const { day, num } = useFormat()
  const [mode, setMode] = useState<Mode>('compare')
  const [index, select] = useState(points.length - 1)
  const p = points[index]
  if (!p)
    return (
      <p className="portfolio-panel" role="status">
        {t('perf.empty')}
      </p>
    )
  const c = p.comparison
  const metrics =
    mode === 'compare'
      ? [
          ['common', num(c?.portfolioPercent, '%')],
          ['index', num(c?.benchmarkPercent, '%')],
          ['spread', num(c?.spreadPercentagePoints) + ' ' + t('perf.pp')],
        ]
      : mode === 'value'
        ? [
            ['value', num(p.valueUsd)],
            ['cash', num(p.cashUsd)],
            ['securities', num(p.securitiesUsd)],
          ]
        : [
            ['portfolio', num(p.portfolioPercent, '%')],
            ['daily', num(p.dailyPercent, '%')],
            ['value', num(p.valueUsd)],
          ]
  const since = anchor(p, mode)
  return (
    <>
      <section className="portfolio-panel">
        <div className="portfolio-toolbar">
          <h2>{t('perf.' + mode)}</h2>
          <div className="switch">
            {modes.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={m === mode}
                onClick={() => setMode(m)}
              >
                {t('perf.' + m)}
              </button>
            ))}
          </div>
        </div>
        <div aria-live="polite" aria-atomic="true">
          <p className="perf-note">
            {since
              ? t(mode === 'compare' ? 'perf.since' : 'perf.from') +
                ' ' +
                day(since) +
                ' – '
              : ''}
            {day(p.date)}
          </p>
          <dl className="perf-metrics">
            {metrics.map(([key, value], i) => (
              <div key={key}>
                <dt>
                  {mode === 'compare' && i < 2 && (
                    <span className={'perf-swatch series-' + i} />
                  )}
                  {t('perf.' + key)}
                </dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {p.gaps.length > 0 && (
            <p className="perf-warning">
              {p.gaps.map((g) => t('perf.' + g)).join(' · ')}
            </p>
          )}
        </div>
        <Plot points={points} mode={mode} index={index} select={select} />
        <p className="perf-note">{t('perf.method')}</p>
      </section>
      <Sessions points={points} index={index} select={select} />
    </>
  )
}

function Workspace({ portfolio }: { portfolio: Portfolio }) {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const { hash } = useLocation()
  const [editor, setEditor] = useState(hash === '#cash')
  const [refresh, setRefresh] = useState(0)
  const [invalid, setInvalid] = useState(false)
  const today = new Date().toISOString().slice(0, 10)
  const from = params.get('from') ?? today.slice(0, 4) + '-01-01'
  const to = params.get('to') ?? today
  const base = '/portfolios/' + portfolio.id
  const api = '/api' + base + '/performance'
  const path = api + '?' + new URLSearchParams({ from, to })
  return (
    <>
      <Link className="portfolio-back" to={base}>
        <ArrowLeft size={17} />
        {portfolio.name}
      </Link>
      <div className="portfolio-toolbar">
        <h1>{t(editor ? 'perf.statement' : 'perf.title')}</h1>
        <Button onClick={() => setEditor(!editor)} aria-expanded={editor}>
          <Wallet size={17} />
          {t(editor ? 'perf.close' : 'perf.statement')}
        </Button>
      </div>
      {portfolio.isArchived && <p>{t('pf.archived')}</p>}
      {editor ? (
        <CashEditor
          path={api + '/cash'}
          archived={portfolio.isArchived}
          onSave={() => {
            setEditor(false)
            setRefresh((n) => n + 1)
          }}
        />
      ) : (
        <>
          {refresh > 0 && <p role="status">{t('perf.saved')}</p>}
          <form
            className="perf-dates"
            key={path}
            onSubmit={(e) => {
              e.preventDefault()
              const data = new FormData(e.currentTarget)
              const start = String(data.get('from')),
                end = String(data.get('to'))
              setInvalid(start > end)
              if (start <= end) setParams({ from: start, to: end })
            }}
          >
            <Field
              label="perf.from"
              name="from"
              type="date"
              required
              min="2022-01-01"
              max="2028-12-31"
              defaultValue={from}
            />
            <Field
              label="perf.to"
              name="to"
              type="date"
              required
              min="2022-01-01"
              max="2028-12-31"
              defaultValue={to}
            />
            <Button type="submit" variant="secondary">
              {t('perf.apply')}
            </Button>
          </form>
          {invalid && <p role="alert">{t('perf.rangeError')}</p>}
          <p className="perf-warning">{t('perf.synthetic')}</p>
          <p className="perf-note">
            {t('bl.fromPerformance')} <Link to={base}>{t('bl.add')}</Link>
          </p>
          <ApiRead
            key={path + ':' + refresh}
            path={path}
            parse={readPerformance}
            errorKey={performanceError}
          >
            {(data) =>
              data.portfolioId === portfolio.id &&
              data.from === from &&
              data.to === to ? (
                <Dashboard points={data.sessions} />
              ) : (
                <p role="alert">{t('pf.loadError')}</p>
              )
            }
          </ApiRead>
        </>
      )}
    </>
  )
}

export function PerformancePage() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  return (
    <section className="page portfolio-page performance">
      {isPortfolioId(id) ? (
        <ApiRead key={id} path={'/api/portfolios/' + id} parse={readPortfolio}>
          {(p) =>
            p.id === id ? (
              <Workspace portfolio={p} />
            ) : (
              <h1>{t('pf.missing')}</h1>
            )
          }
        </ApiRead>
      ) : (
        <h1>{t('pf.missing')}</h1>
      )}
    </section>
  )
}
