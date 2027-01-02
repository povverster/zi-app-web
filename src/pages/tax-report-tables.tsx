import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { pageSize } from '../api/portfolios'
import type {
  TaxAssetYear,
  TaxDividend,
  TaxDividendYear,
  TaxPortfolio,
  TaxReport,
  TaxSale,
  TaxYear,
} from '../api/tax-report'
import { useAmounts } from '../components/amounts'
import { AmountTable } from '../components/ledger-money'
import { Pager } from './trading/controls'
import { countText, dividendKind, isZero } from './tax-report-text'
import { useBalanceFormat } from './use-balance-format'

const currencies = ['Usd', 'Uah'] as const

/** The tax of one year: a line for sales, a line for dividends and the total. */
export function TaxTable({ year }: { year: TaxYear }) {
  const { t, percent } = useBalanceFormat()
  const { money } = useAmounts()
  const withLoss = year.earlierLossUah && !isZero(year.earlierLossUah)
  const lines = [
    ['rp.sales', year.sales, year.earlierLossUah, year.investmentIncomePercent],
    ['rp.dividends', year.dividends, null, year.dividendIncomePercent],
  ] as const
  return (
    <div className="lot-table report-table">
      <AmountTable caption={t('rp.taxYear', { year: year.year })}>
        <thead>
          <tr>
            <th scope="col">{t('rp.source')}</th>
            <th scope="col">{t('rp.result')}</th>
            {withLoss && <th scope="col">{t('rp.earlier')}</th>}
            <th scope="col">{t('rp.taxable')}</th>
            <th scope="col">{t('rp.incomeTax')}</th>
            <th scope="col">{t('rp.levy')}</th>
            <th scope="col">{t('rp.sum')}</th>
          </tr>
        </thead>
        <tbody>
          {lines.map(([label, tax, earlierLoss, rate]) => (
            <tr key={label}>
              <th scope="row">{t(label)}</th>
              <td>{money(tax.incomeUah)}</td>
              {withLoss && <td>{earlierLoss ? money(earlierLoss) : '—'}</td>}
              <td>{money(tax.taxableUah)}</td>
              <td>
                {money(tax.taxUah)}
                <small>{percent(rate)}</small>
              </td>
              <td>
                {money(tax.militaryUah)}
                <small>{percent(year.militaryPercent)}</small>
              </td>
              <td>{money(tax.totalUah)}</td>
            </tr>
          ))}
          <tr className="report-sum">
            <th scope="row">{t('rp.sum')}</th>
            <td colSpan={withLoss ? 6 : 5}>{money(year.totalUah)}</td>
          </tr>
        </tbody>
      </AmountTable>
    </div>
  )
}

/** Two lines, USD and UAH, that belong to the same sale or portfolio. Without one the currency names the line. */
function CurrencyLines({
  lead,
  cells,
  className,
}: {
  lead?: ReactNode
  cells: (currency: (typeof currencies)[number]) => ReactNode[]
  className?: string
}) {
  return (
    <tbody className={className}>
      {currencies.map((currency, line) => (
        <tr key={currency}>
          {line === 0 && lead}
          {lead ? (
            <td>{currency.toUpperCase()}</td>
          ) : (
            <th scope="row">{currency.toUpperCase()}</th>
          )}
          {cells(currency).map((value, i) => (
            <td key={i}>{value}</td>
          ))}
        </tr>
      ))}
    </tbody>
  )
}

/** The sums of the period, also for each portfolio in the report for all of them. */
export function TotalsTable({
  report,
  portfolios,
}: {
  report: TaxReport
  portfolios: TaxPortfolio[]
}) {
  const { t } = useTranslation()
  const { money } = useAmounts()
  const several = portfolios.length > 0
  const rows = [
    ...portfolios.map((item) => ({ ...item, sum: false })),
    { ...report, id: 'sum', name: t('rp.sum'), sum: true },
  ]
  return (
    <div className={'lot-table report-table' + (several ? ' sale-table' : '')}>
      <AmountTable caption={t('rp.totals')}>
        <thead>
          <tr>
            {several && <th scope="col">{t('rp.portfolio')}</th>}
            <th scope="col">{t('hs.currency')}</th>
            <th scope="col">{t('rp.proceeds')}</th>
            <th scope="col">{t('rp.cost')}</th>
            <th scope="col">{t('rp.fees')}</th>
            <th scope="col">{t('rp.income')}</th>
            <th scope="col">{t('rp.dividendIncome')}</th>
            <th scope="col">{t('rp.withheld')}</th>
          </tr>
        </thead>
        {rows.map(({ id, name, sales, dividends, sum }) => (
          <CurrencyLines
            key={id}
            className={several && sum ? 'report-sum' : undefined}
            lead={
              several && (
                <th scope="rowgroup" rowSpan={2}>
                  {name}
                </th>
              )
            }
            cells={(currency) => [
              money(sales[`proceeds${currency}`]),
              money(sales[`cost${currency}`]),
              money(sales[`fees${currency}`]),
              money(sales[`profit${currency}`]),
              money(dividends[`beforeTax${currency}`]),
              // The broker withholds the tax in dollars.
              currency === 'Usd' ? money(dividends.withheldUsd) : '—',
            ]}
          />
        ))}
      </AmountTable>
    </div>
  )
}

/** One table for each year, with a line for each asset and their total. */
function AssetYears<T>({
  caption,
  columns,
  years,
  cells,
}: {
  caption: 'rp.byAssetIn' | 'rp.dividendsByAssetIn'
  columns: string[]
  years: {
    year: number
    assets: { symbol: string | null; name: string | null; amounts: T }[]
    total: T
  }[]
  cells: (amounts: T) => string[]
}) {
  const { t } = useTranslation()
  const { money } = useAmounts()
  const line = (amounts: T) =>
    cells(amounts).map((value, i) => <td key={i}>{money(value)}</td>)
  return years.map(({ year, assets, total }) => (
    <div className="lot-table report-table asset-table" key={year}>
      {years.length > 1 && <h3>{year}</h3>}
      <AmountTable caption={t(caption, { year })}>
        <thead>
          <tr>
            <th scope="col">{t('tr.symbol')}</th>
            <th scope="col">{t('hs.colName')}</th>
            {columns.map((column) => (
              <th scope="col" key={column}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {assets.map(({ symbol, name, amounts }) => (
            <tr key={symbol ?? ''}>
              <th scope="row">{symbol ?? t('dv.noAsset')}</th>
              <td>{name ?? '—'}</td>
              {line(amounts)}
            </tr>
          ))}
          <tr className="report-sum">
            <th scope="row">{t('rp.sum')}</th>
            <td />
            {line(total)}
          </tr>
        </tbody>
      </AmountTable>
    </div>
  ))
}

/** Lines for appendix Ф1 of the tax return, which the user copies into the form. */
export function AssetSales({ years }: { years: TaxAssetYear[] }) {
  const { t } = useTranslation()
  return (
    <>
      <p className="perf-note">{t('rp.assetHelp')}</p>
      <AssetYears
        caption="rp.byAssetIn"
        columns={['rp.proceeds', 'rp.costWithFees', 'rp.income'].map(
          (key) => t(key) + ', UAH',
        )}
        years={years}
        cells={(sales) => [sales.proceedsUah, sales.costUah, sales.profitUah]}
      />
    </>
  )
}
export function AssetDividends({ years }: { years: TaxDividendYear[] }) {
  const { t } = useTranslation()
  return (
    <AssetYears
      caption="rp.dividendsByAssetIn"
      columns={[
        t('dv.beforeTax') + ', USD',
        t('dv.beforeTax') + ', UAH',
        t('rp.withheld') + ', USD',
      ]}
      years={years}
      cells={(sum) => [sum.beforeTaxUsd, sum.beforeTaxUah, sum.withheldUsd]}
    />
  )
}

function Paged<T>({
  title,
  named,
  rows,
  children,
}: {
  title: string
  named: boolean
  rows: T[]
  children: (rows: T[], start: number) => ReactNode
}) {
  const [page, setPage] = useState(1)
  const start = (page - 1) * pageSize
  if (!rows.length) return null
  return (
    <section>
      {named && <h3>{title}</h3>}
      {children(rows.slice(start, start + pageSize), start)}
      <Pager page={page} totalCount={rows.length} onPage={setPage} />
    </section>
  )
}
function Sales({
  title,
  named,
  rows,
}: {
  title: string
  named: boolean
  rows: TaxSale[]
}) {
  const { t, day, rate } = useBalanceFormat()
  const { money, quantity } = useAmounts()
  const dated = (date: string, rateToUah: string) => (
    <>
      {day(date)}
      <small>
        {t('th.Rate')} {rate(rateToUah)}
      </small>
    </>
  )
  return (
    <Paged title={title} named={named} rows={rows}>
      {(shown) => (
        <div className="lot-table sale-table report-table report-rows">
          <AmountTable caption={title}>
            <thead>
              <tr>
                <th scope="col">{t('hs.soldOn')}</th>
                <th scope="col">{t('dv.asset')}</th>
                <th scope="col">{t('hs.bought')}</th>
                <th scope="col">{t('tr.quantity')}</th>
                <th scope="col">{t('hs.currency')}</th>
                <th scope="col">{t('rp.proceeds')}</th>
                <th scope="col">{t('rp.cost')}</th>
                <th scope="col">{t('rp.fees')}</th>
                <th scope="col">{t('rp.income')}</th>
              </tr>
            </thead>
            {shown.map((row) => (
              <CurrencyLines
                key={row.saleTradeId + '/' + row.purchaseTradeId}
                lead={
                  <>
                    <th scope="rowgroup" rowSpan={2}>
                      {dated(row.soldOn, row.saleRate)}
                    </th>
                    <td rowSpan={2}>{row.symbol}</td>
                    <td rowSpan={2}>{dated(row.boughtOn, row.purchaseRate)}</td>
                    <td rowSpan={2}>{quantity(row.quantity)}</td>
                  </>
                }
                cells={(currency) => [
                  money(row.amounts[`proceeds${currency}`]),
                  money(row.amounts[`cost${currency}`]),
                  money(row.amounts[`fees${currency}`]),
                  <strong key="profit">
                    {money(row.amounts[`profit${currency}`])}
                  </strong>,
                ]}
              />
            ))}
          </AmountTable>
        </div>
      )}
    </Paged>
  )
}
function Dividends({
  title,
  named,
  rows,
}: {
  title: string
  named: boolean
  rows: TaxDividend[]
}) {
  const { t, day, rate } = useBalanceFormat()
  const { money } = useAmounts()
  return (
    <Paged title={title} named={named} rows={rows}>
      {(shown, start) => (
        <div className="lot-table report-table report-rows">
          <AmountTable caption={title}>
            <thead>
              <tr>
                <th scope="col">{t('dv.date')}</th>
                <th scope="col">{t('dv.asset')}</th>
                <th scope="col">{t('dv.beforeTax')}, USD</th>
                <th scope="col">{t('th.Rate')}</th>
                <th scope="col">{t('dv.beforeTax')}, UAH</th>
                <th scope="col">{t('rp.withheld')}, USD</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row, i) => {
                const kind = dividendKind(row, t)
                return (
                  <tr key={start + i}>
                    <th scope="row">{day(row.date)}</th>
                    <td>
                      {row.symbol ?? t('dv.noAsset')}
                      {kind && <small>{kind}</small>}
                    </td>
                    <td>{money(row.beforeTaxUsd)}</td>
                    <td>{row.rateToUah ? rate(row.rateToUah) : '—'}</td>
                    <td>{money(row.beforeTaxUah)}</td>
                    <td>{money(row.withheldUsd)}</td>
                  </tr>
                )
              })}
            </tbody>
          </AmountTable>
        </div>
      )}
    </Paged>
  )
}
/** The sales or the dividends, a table for each portfolio. */
export function PortfolioRows({
  kind,
  portfolios,
  named,
}: {
  kind: 'sales' | 'dividends'
  portfolios: TaxPortfolio[]
  named: boolean
}) {
  const { t } = useTranslation()
  const title = (item: TaxPortfolio) =>
    (named ? item.name + ' · ' : '') + countText(kind, [item], t)
  return kind === 'sales' ? (
    <>
      <p className="perf-note">{t('rp.saleHelp')}</p>
      {portfolios.map((item) => (
        <Sales
          key={item.id}
          title={title(item)}
          named={named}
          rows={item.saleRows}
        />
      ))}
    </>
  ) : (
    portfolios.map((item) => (
      <Dividends
        key={item.id}
        title={title(item)}
        named={named}
        rows={item.dividendRows}
      />
    ))
  )
}
