import { useState } from 'react'
import { Link, Route, Routes, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useBalanceFormat } from '../use-balance-format'
import { ApiRead } from '../../components/api-read'
import { BackLink } from '../../components/back-link'
import { Button } from '../../components/ui/button'
import {
  isPortfolioId,
  readPortfolio,
  type Portfolio,
} from '../../api/portfolios'
import {
  correctionPage,
  displayDecimal,
  readInstrument,
  readTrade,
  type Trade,
} from '../../api/trading'
import { firstView } from '../../api/trade-history'
import { TradeRead } from './controls'
import { ExchangeRate } from './rate'
import { TradeEditor } from './editor'
import { History } from './history'
import { TradeImport } from './trade-import'
import { firstPage, pagingQuery } from '../../api/paging'
import { Pager } from '../../components/pager'

function Audit({ base }: { base: string }) {
  const { t } = useTranslation()
  const [paging, setPaging] = useState(firstPage)
  const path =
    '/api' +
    base +
    '/corrections?' +
    new URLSearchParams(pagingQuery(paging)).toString()
  return (
    <>
      <h1>{t('tr.audit')}</h1>
      <section className="portfolio-panel">
        <TradeRead path={path} parse={correctionPage}>
          {(result) => (
            <>
              {!result.items.length && <p>{t('tr.noCorrections')}</p>}
              <ol className="trade-list">
                {result.items.map((c) => (
                  <li key={c.id}>
                    <strong>{c.reason}</strong>
                    <time dateTime={c.createdAtUtc}>{c.createdAtUtc}</time>
                    <span>
                      {t('tr.actor')} · {c.actorAccountId}
                    </span>
                    <div className="portfolio-actions">
                      <Link to={base + '/' + c.originalTradeId}>
                        {t('tr.original')}
                      </Link>
                      <Link to={base + '/' + c.replacementTradeId}>
                        {t('tr.replacement')}
                      </Link>
                    </div>
                  </li>
                ))}
              </ol>
              <Pager
                {...paging}
                totalCount={result.totalCount}
                onPaging={setPaging}
              />
            </>
          )}
        </TradeRead>
      </section>
    </>
  )
}
function Details({
  base,
  row,
  archived,
}: {
  base: string
  row: Trade
  archived: boolean
}) {
  const { recorded } = useBalanceFormat()
  const { t, i18n } = useTranslation()
  const facts = [
    ['tr.side', t('tr.' + row.side)],
    ['tr.quantity', displayDecimal(row.quantity, i18n.resolvedLanguage)],
    ['tr.price', displayDecimal(row.unitPriceUsd, i18n.resolvedLanguage)],
    ['tr.fee', displayDecimal(row.feeUsd, i18n.resolvedLanguage)],
    [
      row.executedAtOriginal ? 'tr.brokerTime' : 'tr.stored',
      recorded(row.executedAtOriginal ?? row.executedAtUtc),
    ],
    ['tr.brokerId', row.brokerTransactionId],
  ]
  return (
    <>
      <h1>{t('tr.detail')}</h1>
      <section className="portfolio-panel">
        <TradeRead
          path={'/api/instruments/' + row.instrumentId}
          parse={readInstrument}
        >
          {(i) => (
            <h2>
              {i.symbol} · {i.name}
            </h2>
          )}
        </TradeRead>
        {row.isSuperseded && <p>{t('tr.notUsed')}</p>}
        <dl className="trade-facts">
          {facts.map(
            ([key, value]) =>
              value && (
                <div key={key}>
                  <dt>{t(key!)}</dt>
                  <dd>{value}</dd>
                </div>
              ),
          )}
        </dl>
        <div className="portfolio-actions">
          <Link to={'/instruments/' + row.instrumentId + '/splits'}>
            {t('hs.splits')}
          </Link>
          {!archived && !row.isSuperseded && (
            <Button asChild variant="secondary">
              <Link to={base + '/' + row.id + '/correct'}>
                {t('tr.correct')}
              </Link>
            </Button>
          )}
          <Link to={base + '/audit'}>{t('tr.audit')}</Link>
        </div>
      </section>
      <ExchangeRate
        tradePath={'/api' + base + '/' + row.id}
        readOnly={archived || row.isSuperseded}
      />
    </>
  )
}
function RecordView({
  base,
  portfolio,
  correct = false,
}: {
  base: string
  portfolio: Portfolio
  correct?: boolean
}) {
  const { t } = useTranslation()
  const { tradeId = '' } = useParams()
  if (!isPortfolioId(tradeId)) return <h1>{t('tr.missing')}</h1>
  return (
    <TradeRead path={'/api' + base + '/' + tradeId} parse={readTrade}>
      {(row) => {
        if (
          row.id.toLowerCase() !== tradeId.toLowerCase() ||
          row.portfolioId !== portfolio.id
        )
          return <h1>{t('tr.missing')}</h1>
        if (!correct)
          return (
            <Details base={base} row={row} archived={portfolio.isArchived} />
          )
        if (portfolio.isArchived || row.isSuperseded)
          return (
            <p role="alert">
              {t(portfolio.isArchived ? 'tr.archived' : 'tr.corrected')}
            </p>
          )
        return (
          <>
            <h1>{t('tr.correct')}</h1>
            <TradeRead
              path={'/api/instruments/' + row.instrumentId}
              parse={readInstrument}
            >
              {(i) => (
                <TradeEditor
                  key={row.id}
                  base={base}
                  original={row}
                  instrument={i}
                />
              )}
            </TradeRead>
          </>
        )
      }}
    </TradeRead>
  )
}
function Workspace({ portfolio }: { portfolio: Portfolio }) {
  const { t } = useTranslation()
  const base = '/portfolios/' + portfolio.id + '/trades'
  // Kept here, so the filters are still set after a trade was opened.
  const [view, setView] = useState(firstView)
  const back = <BackLink to={base}>{t('tr.back')}</BackLink>
  return (
    <>
      <BackLink to={'/portfolios/' + portfolio.id}>{portfolio.name}</BackLink>
      <Routes>
        <Route
          index
          element={
            <History
              base={base}
              portfolio={portfolio}
              view={view}
              onView={setView}
            />
          }
        />
        <Route
          path="new"
          element={
            <>
              {back}
              <h1>{t('tr.new')}</h1>
              {!portfolio.isArchived && <TradeEditor base={base} />}
            </>
          }
        />
        <Route
          path="import"
          element={
            <>
              {back}
              <h1>{t('ti.title')}</h1>
              {!portfolio.isArchived && (
                <TradeImport base={base} portfolio={portfolio} />
              )}
            </>
          }
        />
        <Route
          path="audit"
          element={
            <>
              {back}
              <Audit base={base} />
            </>
          }
        />
        <Route
          path=":tradeId"
          element={
            <>
              {back}
              <RecordView base={base} portfolio={portfolio} />
            </>
          }
        />
        <Route
          path=":tradeId/correct"
          element={
            <>
              {back}
              <RecordView base={base} portfolio={portfolio} correct />
            </>
          }
        />
        <Route
          path="*"
          element={
            <>
              {back}
              <h1>{t('tr.missing')}</h1>
            </>
          }
        />
      </Routes>
    </>
  )
}
export function TradesPage() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  return (
    <section className="page portfolio-page trade-workspace ledger-page">
      {isPortfolioId(id) ? (
        <ApiRead key={id} path={'/api/portfolios/' + id} parse={readPortfolio}>
          {(portfolio) => <Workspace portfolio={portfolio} />}
        </ApiRead>
      ) : (
        <h1>{t('pf.missing')}</h1>
      )}
    </section>
  )
}
