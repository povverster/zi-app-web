import { onlyYear, type SaleAmounts, type TaxReport } from '../api/tax-report'
import { createWorkbook, type Cell, type Sheet } from '../lib/xlsx'
import {
  dividendKind,
  dividendNotes,
  lossNote,
  periodNotes,
  reportTitle,
  type Texts,
} from './tax-report-text'

const cell =
  (style: NonNullable<Cell>['style']) =>
  (value: string): Cell => ({ value, style })
const text = cell('text'),
  head = cell('head'),
  bold = cell('bold'),
  money = cell('money'),
  moneyBold = cell('moneyBold'),
  number = cell('number'),
  rate = cell('rate'),
  date = cell('date')
const currencies = ['Usd', 'Uah'] as const
const saleColumns = ['proceeds', 'cost', 'fees', 'profit'] as const
const columnTexts = {
  proceeds: 'rp.proceeds',
  cost: 'rp.cost',
  fees: 'rp.fees',
  profit: 'rp.income',
}
const saleCells = (sales: SaleAmounts, style: typeof money) =>
  saleColumns.flatMap((column) =>
    currencies.map((currency) => style(sales[`${column}${currency}`])),
  )

/** The report on the page as an Excel file, in the same language and with unrounded amounts. */
export function taxReportFile(
  report: TaxReport,
  texts: Texts,
  /** Null in the report for all portfolios. */
  portfolioName: string | null,
) {
  const { t } = texts
  const named = (name: string) => (portfolioName === null ? [text(name)] : [])
  const gap = portfolioName === null ? [null] : []
  const title = portfolioName === null ? [head(t('rp.portfolio'))] : []
  const uah = (key: string) => head(t(key) + ', UAH')
  const loss = lossNote(report, texts)

  const taxes = report.years.flatMap((row): Cell[][] => {
    const levy = [number(row.militaryPercent)]
    const line = (
      label: string,
      tax: typeof row.sales,
      earlier: string | null,
      percent: string,
    ) => [
      number(String(row.year)),
      text(t(label)),
      money(tax.incomeUah),
      earlier === null ? null : money(earlier),
      money(tax.taxableUah),
      number(percent),
      money(tax.taxUah),
      ...levy,
      money(tax.militaryUah),
      money(tax.totalUah),
    ]
    return [
      line(
        'rp.sales',
        row.sales,
        row.earlierLossUah,
        row.investmentIncomePercent,
      ),
      line('rp.dividends', row.dividends, null, row.dividendIncomePercent),
    ]
  })
  const totals = [
    ...(portfolioName === null
      ? [
          ...report.portfolios.map((item) => ({ ...item, style: money })),
          { ...report, name: t('rp.sum'), style: moneyBold },
        ]
      : [{ ...report, name: portfolioName, style: money }]),
  ].flatMap(({ name, sales, dividends, style }) =>
    currencies.map((currency): Cell[] => [
      style === money ? text(name) : bold(name),
      text(currency.toUpperCase()),
      ...saleColumns.map((column) => style(sales[`${column}${currency}`])),
      style(dividends[`beforeTax${currency}`]),
      currency === 'Usd' ? style(dividends.withheldUsd) : null,
    ]),
  )
  const summary: Sheet = {
    name: t('rp.summary'),
    widths: [30, 20, 20, 20, 20, 16, 16, 16, 16, 16],
    rows: [
      [cell('title')(reportTitle(report, texts))],
      [text(portfolioName ?? t('rp.all'))],
      [text(t('rp.created')), date(report.generatedAtUtc.slice(0, 10))],
      ...[
        ...periodNotes(report, texts),
        ...report.portfolios.flatMap((item) =>
          dividendNotes(report, item, texts).map((note) =>
            portfolioName === null ? item.name + ': ' + note : note,
          ),
        ),
        t('rp.rules'),
      ].map((note) => [text(note)]),
      [],
      [
        head(t('dv.year')),
        head(t('rp.source')),
        uah('rp.result'),
        uah('rp.earlier'),
        uah('rp.taxable'),
        head(t('rp.incomeTax') + ', %'),
        uah('rp.incomeTax'),
        head(t('rp.levy') + ', %'),
        uah('rp.levy'),
        uah('rp.sum'),
      ],
      ...taxes,
      [
        bold(t('rp.total')),
        ...Array<null>(8).fill(null),
        moneyBold(report.totalTaxUah),
      ],
      ...(loss ? [[text(loss)]] : []),
      [],
      [
        head(t('rp.portfolio')),
        head(t('hs.currency')),
        ...saleColumns.map((column) => head(t(columnTexts[column]))),
        head(t('rp.dividendIncome')),
        head(t('rp.withheld')),
      ],
      ...totals,
    ],
  }
  const byAsset: Sheet = {
    name: t('rp.byAsset'),
    widths: [14, 12, 40, 20, 30, 24],
    frozen: 1,
    rows: [
      [
        head(t('dv.year')),
        head(t('dv.asset')),
        head(t('rp.assetName')),
        uah('rp.proceeds'),
        uah('rp.costWithFees'),
        uah('rp.income'),
      ],
      ...report.assetSales.flatMap(({ year, assets, total }): Cell[][] => {
        const line = (amounts: typeof total, style: typeof money) => [
          style(amounts.proceedsUah),
          style(amounts.costUah),
          style(amounts.profitUah),
        ]
        return [
          ...assets.map(({ symbol, name, amounts }) => [
            number(String(year)),
            text(symbol),
            text(name),
            ...line(amounts, money),
          ]),
          [
            bold(t('rp.sum') + ' ' + year),
            null,
            null,
            ...line(total, moneyBold),
          ],
        ]
      }),
    ],
  }
  const sales: Sheet = {
    name: t('rp.sales'),
    widths: [
      ...named('').map(() => 24),
      ...[10, 34, 13, 12, 12, 12, 12],
      ...Array<number>(8).fill(15),
    ],
    frozen: 1,
    rows: [
      [
        ...title,
        head(t('dv.asset')),
        head(t('rp.assetName')),
        head(t('tr.quantity')),
        head(t('hs.bought')),
        head(t('th.Rate')),
        head(t('hs.soldOn')),
        head(t('th.Rate')),
        ...saleColumns.flatMap((column) =>
          currencies.map((currency) =>
            head(t(columnTexts[column]) + ', ' + currency.toUpperCase()),
          ),
        ),
      ],
      ...report.portfolios.flatMap((item) =>
        item.saleRows.map((row) => [
          ...named(item.name),
          text(row.symbol),
          text(row.name),
          number(row.quantity),
          date(row.boughtOn),
          rate(row.purchaseRate),
          date(row.soldOn),
          rate(row.saleRate),
          ...saleCells(row.amounts, money),
        ]),
      ),
      [
        ...gap,
        bold(t('rp.sum')),
        ...Array<null>(6).fill(null),
        ...saleCells(report.sales, moneyBold),
      ],
    ],
  }
  const dividendsByAsset: Sheet = {
    name: t('rp.dividendsByAsset'),
    widths: [14, 12, 40, 20, 20, 24],
    frozen: 1,
    rows: [
      [
        head(t('dv.year')),
        head(t('dv.asset')),
        head(t('rp.assetName')),
        head(t('dv.beforeTax') + ', USD'),
        uah('dv.beforeTax'),
        head(t('rp.withheld') + ', USD'),
      ],
      ...report.assetDividends.flatMap(({ year, assets, total }): Cell[][] => {
        const line = (sum: typeof total, style: typeof money) => [
          style(sum.beforeTaxUsd),
          style(sum.beforeTaxUah),
          style(sum.withheldUsd),
        ]
        return [
          ...assets.map(({ symbol, name, amounts }) => [
            number(String(year)),
            text(symbol ?? t('dv.noAsset')),
            name ? text(name) : null,
            ...line(amounts, money),
          ]),
          [
            bold(t('rp.sum') + ' ' + year),
            null,
            null,
            ...line(total, moneyBold),
          ],
        ]
      }),
    ],
  }
  const dividends: Sheet = {
    name: t('rp.dividends'),
    widths: [...named('').map(() => 24), 12, 10, 34, 24, 17, 12, 17, 17],
    frozen: 1,
    rows: [
      [
        ...title,
        head(t('dv.date')),
        head(t('dv.asset')),
        head(t('rp.assetName')),
        head(t('rp.note')),
        head(t('dv.beforeTax') + ', USD'),
        head(t('th.Rate')),
        uah('dv.beforeTax'),
        head(t('rp.withheld') + ', USD'),
      ],
      ...report.portfolios.flatMap((item) =>
        item.dividendRows.map((row) => {
          const kind = dividendKind(row, t)
          return [
            ...named(item.name),
            date(row.date),
            text(row.symbol ?? t('dv.noAsset')),
            row.name ? text(row.name) : null,
            kind ? text(kind) : null,
            money(row.beforeTaxUsd),
            row.rateToUah ? rate(row.rateToUah) : null,
            money(row.beforeTaxUah),
            money(row.withheldUsd),
          ]
        }),
      ),
      [
        ...gap,
        bold(t('rp.sum')),
        ...Array<null>(3).fill(null),
        moneyBold(report.dividends.beforeTaxUsd),
        null,
        moneyBold(report.dividends.beforeTaxUah),
        moneyBold(report.dividends.withheldUsd),
      ],
    ],
  }
  return createWorkbook([summary, byAsset, sales, dividendsByAsset, dividends])
}

export function taxReportFileName(
  report: TaxReport,
  { t }: Texts,
  portfolioName: string | null,
) {
  const period = onlyYear(report) ?? report.from + ' - ' + report.to
  const name =
    portfolioName === null
      ? t('rp.all') + ' ' + period
      : t('rp.title') + ' ' + period + ' ' + portfolioName
  // These characters are not allowed in file names.
  return name.replace(/[\\/:*?"<>|\p{Cc}]+/gu, '-') + '.xlsx'
}
export function saveFile(file: Blob, name: string) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
