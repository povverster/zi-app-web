import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import { ApiRead } from '../../components/api-read'
import { AmountTable } from '../../components/ledger-money'
import { Pager } from '../../components/pager'
import { PeriodMenu } from '../../components/period-menu'
import { SelectField } from '../../components/select-field'
import { Button } from '../../components/ui/button'
import type { Portfolio } from '../../api/portfolios'
import { tradingError } from '../../api/trading'
import {
  firstView,
  readTradeHistory,
  tradeQuery,
  tradeSorts,
  type TradeHistory,
  type TradeRow,
  type TradeView,
} from '../../api/trade-history'
import { useBalanceFormat } from '../use-balance-format'
import { MissingRates } from './missing-rates'

type ViewProps = {
  view: TradeView
  onView: (view: TradeView) => void
}

function Filters({
  view,
  onView,
  data,
}: ViewProps & { data: Pick<TradeHistory, 'assets' | 'periods'> }) {
  const { t } = useBalanceFormat()
  const change = (next: Partial<TradeView>) =>
    onView({ ...view, page: 1, ...next })
  const all = <option value="">{t('th.all')}</option>
  return (
    <>
      <div className="trade-filters">
        <SelectField
          label={t('th.Symbol')}
          value={view.instrumentId}
          onChange={(instrumentId) => change({ instrumentId })}
        >
          {all}
          {data.assets.map((asset) => (
            <option key={asset.id} value={asset.id}>
              {asset.symbol}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={t('th.Side')}
          value={view.side}
          onChange={(side) => change({ side })}
        >
          {all}
          <option value="Buy">{t('tr.Buy')}</option>
          <option value="Sell">{t('tr.Sell')}</option>
        </SelectField>
        <PeriodMenu
          recent
          value={view.from ? { from: view.from, to: view.to } : null}
          periods={data.periods}
          onChange={(period) => change(period ?? { from: '', to: '' })}
        />
      </div>
      <label>
        <input
          type="checkbox"
          checked={view.includeSuperseded}
          onChange={({ target }) =>
            change({ includeSuperseded: target.checked })
          }
        />{' '}
        {t('tr.include')}
      </label>
    </>
  )
}

function Headings({ view, onView }: ViewProps) {
  const { t } = useBalanceFormat()
  return (
    <thead>
      <tr>
        {tradeSorts.map((sort) => {
          const current = view.sort === sort
          const Icon = !current
            ? ChevronsUpDown
            : view.descending
              ? ArrowDown
              : ArrowUp
          return (
            <th
              key={sort}
              scope="col"
              aria-sort={
                current
                  ? view.descending
                    ? 'descending'
                    : 'ascending'
                  : undefined
              }
            >
              <button
                type="button"
                onClick={() =>
                  onView({
                    ...view,
                    page: 1,
                    sort,
                    // A new column starts with A–Z, or with the newest or largest value.
                    descending: current
                      ? !view.descending
                      : sort !== 'Symbol' && sort !== 'Side',
                  })
                }
              >
                {t('th.' + sort)}
                <Icon aria-hidden="true" size={14} />
              </button>
            </th>
          )
        })}
      </tr>
    </thead>
  )
}

function Row({ base, row }: { base: string; row: TradeRow }) {
  const { t, day, usd, price, quantity, rate } = useBalanceFormat()
  // The date and time stay as the broker recorded them.
  const executed = row.executedAtOriginal ?? row.executedAtUtc
  return (
    <tr>
      <th scope="row">
        <Link to={base + '/' + row.id}>{day(executed.slice(0, 10))}</Link>{' '}
        <span>{executed.slice(11, 16)}</span>
        {row.isSuperseded && <small>{t('tr.notUsed')}</small>}
      </th>
      <td>{row.symbol}</td>
      <td>{t('tr.' + row.side)}</td>
      <td>{quantity(row.quantity)}</td>
      <td>{price(row.unitPriceUsd)}</td>
      <td>{row.amountUsd === null ? '—' : usd(row.amountUsd)}</td>
      <td>{price(row.feeUsd)}</td>
      <td>
        {row.rateStatus === 'Resolved' && row.rateToUah
          ? rate(row.rateToUah)
          : t('th.' + row.rateStatus)}
      </td>
    </tr>
  )
}

export function History({
  base,
  portfolio,
  view,
  onView,
}: ViewProps & { base: string; portfolio: Portfolio }) {
  const { t } = useBalanceFormat()
  const [refresh, setRefresh] = useState(0)
  const top = useRef<HTMLDivElement>(null)
  const filtered = view.instrumentId || view.side || view.from
  return (
    <>
      <div className="portfolio-toolbar">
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
      </div>
      {portfolio.isArchived && <p>{t('tr.archived')}</p>}
      {!portfolio.isArchived && (
        <MissingRates
          portfolioId={portfolio.id}
          onChange={() => setRefresh((n) => n + 1)}
        />
      )}
      <div className="portfolio-panel trade-table" ref={top}>
        {/* The view is not in the key, so the filters keep the focus while it loads. */}
        <ApiRead
          key={refresh}
          path={'/api' + base + '?' + tradeQuery(view)}
          parse={readTradeHistory}
          errorKey={tradingError}
        >
          {(data) => (
            <>
              <Filters view={view} onView={onView} data={data} />
              {data.items.length ? (
                <AmountTable
                  caption={t('th.total', { total: data.totalCount })}
                >
                  <Headings view={view} onView={onView} />
                  <tbody>
                    {data.items.map((row) => (
                      <Row key={row.id} base={base} row={row} />
                    ))}
                  </tbody>
                </AmountTable>
              ) : (
                <p>{t(filtered ? 'th.none' : 'th.empty')}</p>
              )}
              {filtered && (
                <div className="portfolio-actions">
                  <Button
                    variant="secondary"
                    onClick={() =>
                      onView({
                        ...view,
                        page: 1,
                        instrumentId: firstView.instrumentId,
                        side: firstView.side,
                        from: firstView.from,
                        to: firstView.to,
                      })
                    }
                  >
                    {t('th.clear')}
                  </Button>
                </div>
              )}
              <Pager
                page={view.page}
                size={view.size}
                totalCount={data.totalCount}
                onPaging={(paging) => onView({ ...view, ...paging })}
              />
            </>
          )}
        </ApiRead>
      </div>
    </>
  )
}
