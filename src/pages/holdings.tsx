import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ApiRead } from '../components/api-read'
import { Button } from '../components/ui/button'
import { isPortfolioId, readPortfolio, type Portfolio } from '../api/portfolios'
import { ledgerError, readHoldings, type Position } from '../api/holdings'
import { Field } from './trading/controls'
import { MissingRates } from './trading/missing-rates'
import { Totals } from '../components/ledger-money'
import { useAmounts } from '../components/amounts'
import { useBalanceFormat } from './use-balance-format'
import { LotTable, SaleTable, TradeLink } from './holdings-tables'
import { ExactAmounts } from '../components/exact-amounts'

const isHeld = (p: Position) => Number(p.quantity) !== 0
function PositionPanel({
  position: p,
  base,
}: {
  position: Position
  base: string
}) {
  const { t } = useTranslation()
  const { quantity } = useAmounts()
  const { moment } = useBalanceFormat()
  const splits = '/instruments/' + p.instrument.id + '/splits'
  return (
    <section className="portfolio-panel ledger-position">
      <div className="ledger-heading">
        <h2>
          {p.instrument.symbol} · {p.instrument.name}
        </h2>
        <Link to={splits}>{t('hs.splits')}</Link>
      </div>
      <p>
        {t('tr.quantity')} <strong>{quantity(p.quantity)}</strong>
      </p>
      {p.splits.length > 0 && (
        <details>
          <summary>
            {t('hs.appliedSplits')} ({p.splits.length})
          </summary>
          <ul>
            {p.splits.map((s) => (
              <li key={s.id}>
                <Link to={splits + '/' + s.id}>
                  {moment(s.effectiveAtOriginal ?? s.effectiveAtUtc)}
                </Link>{' '}
                · {quantity(s.numerator)} : {quantity(s.denominator)}
              </li>
            ))}
          </ul>
        </details>
      )}
      {p.status === 'PendingRates' ? (
        <>
          <h3>{t('hs.pending')}</h3>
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
          <Totals caption="hs.positionTotals" value={p.realizedTotals} />
          <details>
            <summary>
              {t('hs.lots')} ({p.openLots.length})
            </summary>
            {p.openLots.length === 0 ? (
              <p>{t('hs.noLots')}</p>
            ) : (
              <LotTable base={base} lots={p.openLots} />
            )}
          </details>
          <details>
            <summary>
              {t('hs.matches')} ({p.realizedMatches.length})
            </summary>
            {p.realizedMatches.length === 0 ? (
              <p>{t('hs.noMatches')}</p>
            ) : (
              <SaleTable base={base} sales={p.realizedMatches} />
            )}
          </details>
        </>
      )}
    </section>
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
  // The address keeps the choice for the way back from a trade.
  const [all, setAll] = useState(params.get('assets') === 'all')
  const view = (time: string, withSold: boolean) =>
    setParams(
      {
        ...(time && { asOf: time }),
        ...(withSold && { assets: 'all' }),
      },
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
          else view(value, all)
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
            const held = data.positions.filter(isHeld)
            const sold = data.positions.length - held.length
            return (
              <>
                <section className="portfolio-panel">
                  <h2>{t('hs.portfolioTotals')}</h2>
                  {data.realizedTotals ? (
                    <Totals caption="hs.realized" value={data.realizedTotals} />
                  ) : (
                    <p role="status">{t('hs.totalPending')}</p>
                  )}
                  <ExactAmounts />
                  <p>{t('hs.asOfTime', { time: moment(data.asOfUtc) })}</p>
                </section>
                {!data.positions.length && (
                  <p className="portfolio-panel">{t('hs.empty')}</p>
                )}
                {sold > 0 && (
                  <label className="view-option">
                    <input
                      type="checkbox"
                      checked={all}
                      onChange={({ target }) => {
                        setAll(target.checked)
                        view(asOf, target.checked)
                      }}
                    />{' '}
                    {t('hs.showSold', { count: sold })}
                  </label>
                )}
                {sold > 0 && !held.length && !all && (
                  <p className="portfolio-panel">{t('hs.allSold')}</p>
                )}
                {(all ? data.positions : held).map((p) => (
                  <PositionPanel
                    key={p.instrument.id}
                    position={p}
                    base={base}
                  />
                ))}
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
