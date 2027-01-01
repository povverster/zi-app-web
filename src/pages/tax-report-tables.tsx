import { Fragment, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { pageSize } from '../api/portfolios'
import type {
  TaxDividend,
  TaxPortfolio,
  TaxReport,
  TaxSale,
  TaxYear,
} from '../api/tax-report'
import { useAmounts } from '../components/amounts'
import { AmountTable } from '../components/ledger-money'
import { Pager } from './trading/controls'
import { dividendKind, isZero } from './tax-report-text'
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

function Paged<T>({
  title,
  note,
  rows,
  children,
}: {
  title: string
  note?: string
  rows: T[]
  children: (rows: T[], start: number) => ReactNode
}) {
  const [page, setPage] = useState(1)
  const start = (page - 1) * pageSize
  if (!rows.length) return null
  return (
    <section className="portfolio-panel">
      <h2>{title}</h2>
      {note && <p className="perf-note">{note}</p>}
      {children(rows.slice(start, start + pageSize), start)}
      <Pager page={page} totalCount={rows.length} onPage={setPage} />
    </section>
  )
}
export function SalesPanel({
  title,
  rows,
}: {
  title: string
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
    <Paged title={title} note={t('rp.saleHelp')} rows={rows}>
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
export function DividendsPanel({
  title,
  rows,
}: {
  title: string
  rows: TaxDividend[]
}) {
  const { t, day, rate } = useBalanceFormat()
  const { money } = useAmounts()
  return (
    <Paged title={title} rows={rows}>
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
export function PortfolioRows({
  portfolios,
  named,
}: {
  portfolios: TaxPortfolio[]
  named: boolean
}) {
  const { t } = useTranslation()
  return portfolios.map((item) => {
    const title = (key: string, total: number) =>
      (named ? item.name + ' · ' : '') + t(key, { total })
    return (
      <Fragment key={item.id}>
        <SalesPanel
          // A sale of units from several purchases has several rows.
          title={title(
            'rp.saleCount',
            new Set(item.saleRows.map((row) => row.saleTradeId)).size,
          )}
          rows={item.saleRows}
        />
        <DividendsPanel
          title={title('rp.dividendCount', item.dividendRows.length)}
          rows={item.dividendRows}
        />
      </Fragment>
    )
  })
}
