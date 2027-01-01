import { useState } from 'react'
import { Link, Route, Routes, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ApiRead } from '../../components/api-read'
import { Button } from '../../components/ui/button'
import {
  isPortfolioId,
  readPortfolio,
  type Portfolio,
} from '../../api/portfolios'
import {
  correctionPage,
  tradeHistory,
  displayDecimal,
  readInstrument,
  readTrade,
  type Trade,
} from '../../api/trading'
import { TradeRead, Pager } from './controls'
import { ExchangeRate } from './rate'
import { MissingRates } from './missing-rates'
import { TradeEditor } from './editor'
import { TradeImport } from './trade-import'

function List({ base, portfolio }: { base: string; portfolio: Portfolio }) {
  const { t, i18n } = useTranslation()
  const [page, setPage] = useState(1)
  const [all, setAll] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const path =
    '/api' +
    base +
    '?' +
    new URLSearchParams({
      page: String(page),
      pageSize: '20',
      includeSuperseded: String(all),
    })
  return (
    <>
      <h1>{t('nav.trades')}</h1>
      <div className="portfolio-actions">
        <Button asChild variant="secondary">
          <Link to={'/portfolios/' + portfolio.id + '/holdings'}>
            {t('hs.holdings')}
          </Link>
        </Button>
        {!portfolio.isArchived && (
          <>
            <Button asChild>
              <Link to={base + '/import'}>{t('ti.title')}</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link to={base + '/new'}>{t('tr.new')}</Link>
            </Button>
          </>
        )}
        <Button variant="secondary" asChild>
          <Link to={base + '/audit'}>{t('tr.audit')}</Link>
        </Button>
      </div>
      {!portfolio.isArchived && (
        <MissingRates
          portfolioId={portfolio.id}
          onChange={() => setRefresh((n) => n + 1)}
        />
      )}
      <div className="portfolio-panel">
        <label>
          <input
            type="checkbox"
            checked={all}
            onChange={(e) => {
              setAll(e.target.checked)
              setPage(1)
            }}
          />{' '}
          {t('tr.include')}
        </label>
        <TradeRead key={refresh} path={path} parse={tradeHistory}>
          {(result) => (
            <>
              {!result.items.length && <p>{t('tr.empty')}</p>}
              <ul className="trade-list">
                {result.items.map((row) => (
                  <li key={row.id}>
                    <Link to={base + '/' + row.id}>
                      <strong>
                        {t('tr.' + row.side)} ·{' '}
                        {displayDecimal(row.quantity, i18n.resolvedLanguage)} ×{' '}
                        {displayDecimal(
                          row.unitPriceUsd,
                          i18n.resolvedLanguage,
                        )}{' '}
                        USD
                      </strong>
                      <span>{row.executedAtOriginal ?? row.executedAtUtc}</span>
                    </Link>
                    <span>{row.instrument.symbol}</span>
                    <span>
                      {t('tr.' + row.rateStatus)}
                      {row.isSuperseded && ' · ' + t('tr.notUsed')}
                    </span>
                  </li>
                ))}
              </ul>
              <Pager
                page={page}
                totalCount={result.totalCount}
                onPage={setPage}
              />
            </>
          )}
        </TradeRead>
      </div>
    </>
  )
}
function Audit({ base }: { base: string }) {
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  const path = '/api' + base + '/corrections?page=' + page + '&pageSize=20'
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
                page={page}
                totalCount={result.totalCount}
                onPage={setPage}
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
  const { t, i18n } = useTranslation()
  const facts = [
    ['tr.side', t('tr.' + row.side)],
    ['tr.quantity', displayDecimal(row.quantity, i18n.resolvedLanguage)],
    ['tr.price', displayDecimal(row.unitPriceUsd, i18n.resolvedLanguage)],
    ['tr.fee', displayDecimal(row.feeUsd, i18n.resolvedLanguage)],
    [
      row.executedAtOriginal ? 'tr.brokerTime' : 'tr.storedUtc',
      row.executedAtOriginal ?? row.executedAtUtc,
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
  const back = (
    <Link className="portfolio-back" to={base}>
      {t('tr.back')}
    </Link>
  )
  return (
    <>
      <Link className="portfolio-back" to={'/portfolios/' + portfolio.id}>
        {portfolio.name}
      </Link>
      {portfolio.isArchived && <p>{t('tr.archived')}</p>}
      <Routes>
        <Route index element={<List base={base} portfolio={portfolio} />} />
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
