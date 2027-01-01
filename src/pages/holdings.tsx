import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ApiRead } from '../components/api-read'
import { Button } from '../components/ui/button'
import { isPortfolioId, readPortfolio, type Portfolio } from '../api/portfolios'
import { brokerInstant, displayDecimal } from '../api/trading'
import { ledgerError, readHoldings, type Position } from '../api/holdings'
import { Field } from './trading/controls'
import { MissingRates } from './trading/missing-rates'

import { MoneyTable, Totals } from '../components/ledger-money'
function PositionPanel({
  position: p,
  base,
}: {
  position: Position
  base: string
}) {
  const { t, i18n } = useTranslation()
  const local = (value: string) => displayDecimal(value, i18n.resolvedLanguage)
  const splits = '/instruments/' + p.instrument.id + '/splits'
  const trade = (id: string) => base + '/trades/' + id
  return (
    <section className="portfolio-panel ledger-position">
      <div className="ledger-heading">
        <h2>
          {p.instrument.symbol} · {p.instrument.name}
        </h2>
        <Link to={splits}>{t('hs.splits')}</Link>
      </div>
      <p>
        {t('tr.quantity')} <strong>{local(p.quantity)}</strong>
      </p>
      {p.splitIds.length > 0 && (
        <details>
          <summary>
            {t('hs.appliedSplits')} ({p.splitIds.length})
          </summary>
          <ul>
            {p.splitIds.map((id) => (
              <li key={id}>
                <Link to={splits + '/' + id}>{id}</Link>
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
                <Link to={trade(b.tradeId)}>
                  {t('tr.' + b.status)} · {b.tradeId}
                </Link>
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
            {p.openLots.length === 0 && <p>{t('hs.noLots')}</p>}
            <ul className="ledger-records">
              {p.openLots.map((lot) => (
                <li key={lot.purchaseTradeId}>
                  <Link to={trade(lot.purchaseTradeId)}>
                    {t('hs.purchase')} · {lot.purchaseTradeId}
                  </Link>
                  <p>
                    {t('tr.quantity')} <strong>{local(lot.quantity)}</strong>
                  </p>
                  <MoneyTable
                    caption="hs.remaining"
                    rows={[
                      ['hs.cost', lot.purchaseCostUsd, lot.purchaseCostUah],
                      ['hs.buyFee', lot.purchaseFeeUsd, lot.purchaseFeeUah],
                    ]}
                  />
                  <p>
                    {t('hs.purchaseRate')} · {lot.exchangeRateId}
                  </p>
                </li>
              ))}
            </ul>
          </details>
          <details>
            <summary>
              {t('hs.matches')} ({p.realizedMatches.length})
            </summary>
            {p.realizedMatches.length === 0 && <p>{t('hs.noMatches')}</p>}
            <ul className="ledger-records">
              {p.realizedMatches.map((m) => (
                <li key={m.purchaseTradeId + '/' + m.saleTradeId}>
                  <Link to={trade(m.purchaseTradeId)}>
                    {t('hs.purchase')} · {m.purchaseTradeId}
                  </Link>
                  <Link to={trade(m.saleTradeId)}>
                    {t('hs.sale')} · {m.saleTradeId}
                  </Link>
                  <p>
                    {t('hs.matched')} <strong>{local(m.quantity)}</strong>
                  </p>
                  <MoneyTable
                    caption="hs.matchResult"
                    rows={[
                      ['hs.cost', m.purchaseCostUsd, m.purchaseCostUah],
                      ['hs.proceeds', m.saleProceedsUsd, m.saleProceedsUah],
                      ['hs.buyFee', m.purchaseFeeUsd, m.purchaseFeeUah],
                      ['hs.sellFee', m.saleFeeUsd, m.saleFeeUah],
                      ['hs.profit', m.profitUsd, m.profitUah],
                    ]}
                  />
                  <p>
                    {t('hs.purchaseRate')} · {m.purchaseRateId}
                  </p>
                  <p>
                    {t('hs.saleRate')} · {m.saleRateId}
                  </p>
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
    </section>
  )
}
function Cutoff({
  initial,
  apply,
}: {
  initial: string
  apply: (value: string) => void
}) {
  const { t } = useTranslation()
  const [value, setValue] = useState(initial)
  const [invalid, setInvalid] = useState(false)
  return (
    <form
      className="portfolio-panel ledger-filter"
      onSubmit={(e) => {
        e.preventDefault()
        if (value && !brokerInstant.test(value)) {
          setInvalid(true)
          return
        }
        setInvalid(false)
        apply(value)
      }}
    >
      <Field
        label="hs.cutoff"
        value={value}
        maxLength={32}
        placeholder="2025-12-31T23:59:59+02:00"
        aria-describedby="cutoff-help"
        aria-invalid={invalid || undefined}
        onChange={(e) => {
          setValue(e.target.value)
          setInvalid(false)
        }}
      />
      <p id="cutoff-help">{t('hs.cutoffHelp')}</p>
      <div className="portfolio-actions">
        <Button type="submit">{t('hs.apply')}</Button>
        {(initial || value) && (
          <Button
            variant="secondary"
            onClick={() => {
              setValue('')
              setInvalid(false)
              apply('')
            }}
          >
            {t('hs.current')}
          </Button>
        )}
      </div>
      {invalid && <p role="alert">{t('hs.timeInvalid')}</p>}
    </form>
  )
}
function Holdings({ portfolio }: { portfolio: Portfolio }) {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const [refresh, setRefresh] = useState(0)
  const asOf = params.get('asOf') ?? ''
  const base = '/portfolios/' + portfolio.id
  const path =
    '/api' +
    base +
    '/holdings' +
    (asOf ? '?' + new URLSearchParams({ asOf }) : '')
  return (
    <>
      <Link className="portfolio-back" to={base}>
        {portfolio.name}
      </Link>
      <h1>{t('hs.holdings')}</h1>
      {portfolio.isArchived && <p>{t('pf.archived')}</p>}
      <Cutoff
        key={asOf}
        initial={asOf}
        apply={(value) => {
          if (value === asOf) setRefresh((n) => n + 1)
          else setParams(value ? { asOf: value } : {})
        }}
      />
      {!portfolio.isArchived && (
        <MissingRates
          portfolioId={portfolio.id}
          onChange={() => setRefresh((n) => n + 1)}
        />
      )}
      {asOf && !brokerInstant.test(asOf) ? (
        <p role="alert">{t('hs.timeInvalid')}</p>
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
            return (
              <>
                <section className="portfolio-panel">
                  <h2>{t('hs.portfolioTotals')}</h2>
                  {data.realizedTotals ? (
                    <Totals caption="hs.realized" value={data.realizedTotals} />
                  ) : (
                    <p role="status">{t('hs.totalPending')}</p>
                  )}
                  <p>
                    {t('hs.asOf')}{' '}
                    <time dateTime={data.asOfUtc}>{data.asOfUtc}</time>
                  </p>
                  <p>
                    {t('hs.version')} · {data.calculationVersion}
                  </p>
                </section>
                {!data.positions.length && (
                  <p className="portfolio-panel">{t('hs.empty')}</p>
                )}
                {data.positions.map((p) => (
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
