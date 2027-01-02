import { Fragment, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ApiRead } from '../components/api-read'
import { Button } from '../components/ui/button'
import { isPortfolioId, readPortfolio, type Portfolio } from '../api/portfolios'
import { ledgerError, readHoldings, type Position } from '../api/holdings'
import { splitDay } from '../api/split-day'
import { Field } from './trading/controls'
import { MissingRates } from './trading/missing-rates'
import { Totals } from '../components/ledger-money'
import { useAmounts } from '../components/amounts'
import { useBalanceFormat } from './use-balance-format'
import { LotTable, SaleTable, TradeLink } from './holdings-tables'
import { ExactAmounts } from '../components/exact-amounts'
import { Tabs } from '../components/tabs'

const isHeld = (p: Position) => Number(p.quantity) !== 0
/** One line for each asset. A click shows its units, sales and splits. */
function Positions({
  positions,
  base,
}: {
  positions: Position[]
  base: string
}) {
  const { t } = useTranslation()
  return (
    <section className="portfolio-panel positions">
      {/* Each line has its own labels for screen readers and small screens. */}
      <div className="position-columns" aria-hidden="true">
        <span>{t('tr.symbol')}</span>
        <span>{t('hs.colName')}</span>
        <span>{t('tr.quantity')}</span>
        <span>{t('hs.colResult')}, USD</span>
        <span>{t('hs.colResult')}, UAH</span>
      </div>
      {positions.map((p) => (
        <details key={p.instrument.id}>
          <PositionLine position={p} />
          <PositionDetails position={p} base={base} />
        </details>
      ))}
    </section>
  )
}
function PositionLine({ position: p }: { position: Position }) {
  const { t } = useTranslation()
  const { money, quantity } = useAmounts()
  const { symbol, name } = p.instrument
  const figure = (label: string, value: string) => (
    <span>
      <small>{label}</small> {value}
    </span>
  )
  const result = (currency: 'Usd' | 'Uah') =>
    p.status === 'PendingRates' || !p.realizedMatches.length
      ? '—'
      : money(p.realizedTotals[`profit${currency}`])
  return (
    <summary>
      <ChevronRight size={16} aria-hidden="true" />
      <strong>{symbol}</strong>
      <span>{name !== symbol && name}</span>
      {figure(t('tr.quantity'), quantity(p.quantity))}
      {p.status === 'PendingRates' ? (
        <span className="position-pending">{t('hs.pending')}</span>
      ) : (
        (['Usd', 'Uah'] as const).map((currency) => (
          <Fragment key={currency}>
            {figure(
              t('hs.colResult') + ', ' + currency.toUpperCase(),
              result(currency),
            )}
          </Fragment>
        ))
      )}
    </summary>
  )
}
function PositionDetails({
  position: p,
  base,
}: {
  position: Position
  base: string
}) {
  const { t } = useTranslation()
  const { quantity } = useAmounts()
  const { day } = useBalanceFormat()
  const splits = '/instruments/' + p.instrument.id + '/splits'
  return (
    <div>
      {p.status === 'PendingRates' ? (
        <>
          <p>{t('hs.blocked')}</p>
          <ul>
            {p.rateBlockers.map((b) => (
              <li key={b.tradeId}>
                <TradeLink base={base} trade={b.trade} /> ·{' '}
                {t('tr.' + b.trade.side)} · {t('tr.' + b.status)}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          {p.openLots.length > 0 && (
            <>
              <h3>
                {t('hs.lots')} ({p.openLots.length})
              </h3>
              <LotTable base={base} lots={p.openLots} />
            </>
          )}
          {p.realizedMatches.length > 0 && (
            <>
              <h3>
                {t('hs.matches')} ({p.realizedMatches.length})
              </h3>
              <SaleTable base={base} sales={p.realizedMatches} />
              <Totals caption="hs.positionTotals" value={p.realizedTotals} />
            </>
          )}
        </>
      )}
      {p.splits.length > 0 && (
        <>
          <h3>
            {t('hs.appliedSplits')} ({p.splits.length})
          </h3>
          <ul>
            {p.splits.map((s) => (
              <li key={s.id}>
                <Link to={splits + '/' + s.id}>
                  {day(splitDay(s.effectiveAtUtc))}
                </Link>{' '}
                · {quantity(s.numerator)} : {quantity(s.denominator)}
              </li>
            ))}
          </ul>
        </>
      )}
      <p>
        <Link to={splits}>{t('hs.splits')}</Link>
      </p>
    </div>
  )
}
const today = () => new Date().toISOString().slice(0, 10)
const isDate = (value: string) =>
  /^\d{4}-\d\d-\d\d$/.test(value) && !Number.isNaN(Date.parse(value))
function DateFilter({
  initial,
  apply,
}: {
  initial: string
  apply: (value: string) => void
}) {
  const { t } = useTranslation()
  const [value, setValue] = useState(initial)
  return (
    <form
      className="portfolio-panel ledger-filter"
      onSubmit={(e) => {
        e.preventDefault()
        apply(value)
      }}
    >
      <Field
        label="hs.date"
        type="date"
        value={value}
        max={today()}
        aria-describedby="date-help"
        onChange={(e) => setValue(e.target.value)}
      />
      <p id="date-help">{t('hs.dateHelp')}</p>
      <div className="portfolio-actions">
        <Button type="submit">{t('hs.apply')}</Button>
        {(initial || value) && (
          <Button
            variant="secondary"
            onClick={() => {
              setValue('')
              apply('')
            }}
          >
            {t('hs.current')}
          </Button>
        )}
      </div>
    </form>
  )
}
function Holdings({ portfolio }: { portfolio: Portfolio }) {
  const { t } = useTranslation()
  const { moment } = useBalanceFormat()
  const [params, setParams] = useSearchParams()
  const [refresh, setRefresh] = useState(0)
  // Older links contain a time after the date.
  const asOf = (params.get('asOf') ?? '').slice(0, 10)
  // The address keeps the tab for the way back from a trade.
  const [tab, setTab] = useState(params.get('tab') ?? '')
  const view = (time: string, tab: string) =>
    setParams(
      { ...(time && { asOf: time }), ...(tab && { tab }) },
      { replace: time === asOf },
    )
  const base = '/portfolios/' + portfolio.id
  const path =
    '/api' +
    base +
    '/holdings' +
    // The API takes a moment that is not in the future. Today is the current view.
    (asOf && asOf < today()
      ? '?' + new URLSearchParams({ asOf: asOf + 'T23:59:59.999999Z' })
      : '')
  return (
    <>
      <Link className="portfolio-back" to={base}>
        {portfolio.name}
      </Link>
      <h1>{t('hs.holdings')}</h1>
      {portfolio.isArchived && <p>{t('pf.archived')}</p>}
      <DateFilter
        key={asOf}
        initial={asOf}
        apply={(value) => {
          if (value === asOf) setRefresh((n) => n + 1)
          else view(value, tab)
        }}
      />
      {!portfolio.isArchived && (
        <MissingRates
          portfolioId={portfolio.id}
          onChange={() => setRefresh((n) => n + 1)}
        />
      )}
      {asOf && !isDate(asOf) ? (
        <p role="alert">{t('hs.dateInvalid')}</p>
      ) : (
        <ApiRead
          key={path + ':' + refresh}
          path={path}
          parse={readHoldings}
          errorKey={ledgerError}
          loadingKey="tr.loading"
        >
          {(data) => {
            if (data.portfolioId !== portfolio.id)
              return <p role="alert">{t('pf.missing')}</p>
            if (!data.positions.length)
              return <p className="portfolio-panel">{t('hs.empty')}</p>
            const held = data.positions.filter(isHeld)
            const sold = data.positions.filter((p) => !isHeld(p))
            return (
              <>
                <p className="mt-5">
                  {t('hs.asOfTime', { time: moment(data.asOfUtc) })}
                </p>
                <Tabs
                  label={t('hs.holdings')}
                  open={tab}
                  onOpen={(next) => {
                    setTab(next)
                    view(asOf, next)
                  }}
                  aside={<ExactAmounts />}
                  tabs={[
                    {
                      id: 'held',
                      label: t('hs.held', { total: held.length }),
                      content: held.length ? (
                        <Positions positions={held} base={base} />
                      ) : (
                        <p className="portfolio-panel">{t('hs.allSold')}</p>
                      ),
                    },
                    ...(sold.length
                      ? [
                          {
                            id: 'sold',
                            label: t('hs.sold', { total: sold.length }),
                            content: <Positions positions={sold} base={base} />,
                          },
                        ]
                      : []),
                    {
                      id: 'results',
                      label: t('hs.portfolioTotals'),
                      content: (
                        <section className="portfolio-panel">
                          {data.realizedTotals ? (
                            <Totals
                              caption="hs.realized"
                              value={data.realizedTotals}
                            />
                          ) : (
                            <p role="status">{t('hs.totalPending')}</p>
                          )}
                        </section>
                      ),
                    },
                  ]}
                />
              </>
            )
          }}
        </ApiRead>
      )}
    </>
  )
}
export function HoldingsPage() {
  const { id = '' } = useParams(),
    { t } = useTranslation()
  return (
    <section className="page portfolio-page trade-workspace ledger-page">
      {isPortfolioId(id) ? (
        <ApiRead key={id} path={'/api/portfolios/' + id} parse={readPortfolio}>
          {(p) => <Holdings portfolio={p} />}
        </ApiRead>
      ) : (
        <h1>{t('pf.missing')}</h1>
      )}
    </section>
  )
}
