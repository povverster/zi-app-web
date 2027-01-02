import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { getApiJson } from '../api/client'
import { isPortfolioId, readPortfolio, type Portfolio } from '../api/portfolios'
import {
  lastFinishedQuarter,
  quarterPeriod,
  readTaxReport,
  readTaxYears,
  taxReportError,
  taxReportPath,
  taxYearsPath,
  yearPeriod,
  type MissingReportRates,
  type TaxReport,
  type TaxReportResult,
} from '../api/tax-report'
import type { Period } from '../api/periods'
import { useAmounts } from '../components/amounts'
import { ApiRead } from '../components/api-read'
import { ExactAmounts } from '../components/exact-amounts'
import { ReportYear } from '../components/report-year'
import { Tabs } from '../components/tabs'
import { Button } from '../components/ui/button'
import { Field, Message } from './trading/controls'
import { MissingRates } from './trading/missing-rates'
import { saveFile, taxReportFile, taxReportFileName } from './tax-report-file'
import {
  AssetDividends,
  AssetSales,
  PortfolioRows,
  TaxTable,
  TotalsTable,
} from './tax-report-tables'
import {
  countText,
  dividendNotes,
  dividendNotesClass,
  lossNote,
  periodNotes,
  reportTitle,
} from './tax-report-text'
import { useBalanceFormat } from './use-balance-format'
import './performance.css'

const kinds = {
  year: 'rp.fullYear',
  quarter: 'rp.quarter',
  dates: 'rp.dates',
}
type Kind = keyof typeof kinds

function PeriodForm({
  years,
  busy,
  onGenerate,
}: {
  years: number[]
  busy: boolean
  onGenerate: (period: Period) => void
}) {
  const { t, i18n } = useTranslation()
  const now = new Date()
  const today = now.toISOString().slice(0, 10)
  const [kind, setKind] = useState<Kind>('year')
  // A tax return is for the last finished year.
  const [year, setYear] = useState(now.getUTCFullYear() - 1)
  const [quarter, setQuarter] = useState(() => lastFinishedQuarter(now))
  const [dates, setDates] = useState<Period>({
    from: today.slice(0, 4) + '-01-01',
    to: today,
  })
  const [error, setError] = useState('')
  const month = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    month: 'long',
    timeZone: 'UTC',
  })
  const limits = { min: '2000-01-01', max: today.slice(0, 4) + '-12-31' }

  function submit(event: FormEvent) {
    event.preventDefault()
    const period =
      kind === 'year'
        ? yearPeriod(year)
        : kind === 'quarter'
          ? quarterPeriod(quarter.year, quarter.quarter)
          : dates
    const valid =
      period.from >= limits.min &&
      period.from <= period.to &&
      period.to <= limits.max
    setError(valid ? '' : 'rp.dateError')
    if (valid) onGenerate(period)
  }
  return (
    <form noValidate onSubmit={submit}>
      <div className="perf-dates">
        <label className="field">
          <span>{t('rp.period')}</span>
          <select
            value={kind}
            onChange={({ target }) => {
              setKind(target.value as Kind)
              setError('')
            }}
          >
            {Object.entries(kinds).map(([value, label]) => (
              <option key={value} value={value}>
                {t(label)}
              </option>
            ))}
          </select>
        </label>
        {kind === 'year' && (
          <ReportYear year={year} years={years} onChange={setYear} />
        )}
        {kind === 'quarter' && (
          <>
            <ReportYear
              year={quarter.year}
              years={years}
              onChange={(year) => setQuarter({ ...quarter, year })}
            />
            <label className="field">
              <span>{t('rp.quarter')}</span>
              <select
                value={quarter.quarter}
                onChange={({ target }) =>
                  setQuarter({ ...quarter, quarter: Number(target.value) })
                }
              >
                {[1, 2, 3, 4].map((value) => (
                  <option key={value} value={value}>
                    {value}: {month.format(Date.UTC(2000, value * 3 - 3))} –{' '}
                    {month.format(Date.UTC(2000, value * 3 - 1))}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {kind === 'dates' &&
          (['from', 'to'] as const).map((side) => (
            <Field
              key={side}
              label={'rp.' + side}
              type="date"
              required
              {...limits}
              value={dates[side]}
              aria-invalid={Boolean(error)}
              onChange={({ target }) =>
                setDates({ ...dates, [side]: target.value })
              }
            />
          ))}
        <Button type="submit" disabled={busy}>
          {t(busy ? 'rp.generating' : 'rp.generate')}
        </Button>
      </div>
      <Message>{error}</Message>
    </form>
  )
}

function NoNbuRates({
  missing,
  onChange,
}: {
  missing: MissingReportRates[]
  onChange: () => void
}) {
  const { t } = useTranslation()
  return (
    <section className="portfolio-panel">
      <h2>{t('rp.missing')}</h2>
      <p>{t('rp.missingHelp')}</p>
      {missing.map((item) => (
        <div key={item.portfolioId}>
          <p>
            <Link to={'/portfolios/' + item.portfolioId + '/trades'}>
              {item.portfolioName}
            </Link>
            {'. '}
            {t('rp.missingCount', item)}
          </p>
          {item.trades > 0 &&
            (item.isArchived ? (
              <p>
                {t('rp.restore')}{' '}
                <Link to={'/portfolios/' + item.portfolioId}>
                  {t('rp.openPortfolio')}
                </Link>
              </p>
            ) : (
              <MissingRates
                primary
                portfolioId={item.portfolioId}
                onChange={onChange}
              />
            ))}
          {item.dividends > 0 && (
            <MissingRates
              kind="dividends"
              primary
              portfolioId={item.portfolioId}
              onChange={onChange}
            />
          )}
        </div>
      ))}
    </section>
  )
}
function NoTaxRates({ years }: { years: number[] }) {
  const { t } = useTranslation()
  return (
    <section className="portfolio-panel">
      <h2>{t('rp.noRates')}</h2>
      <p>{t('rp.noRatesHelp')}</p>
      <ul>
        {years.map((year) => (
          <li key={year}>
            <Link to={'/tax-settings/' + year}>
              {t('rp.enterRates', { year })}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Summary({ report, several }: { report: TaxReport; several: boolean }) {
  const { t, day } = useBalanceFormat()
  const { money } = useAmounts()
  const loss = lossNote(report, { t, day, money })
  const metrics = [
    ['rp.salesProfit', report.sales.profitUah],
    ['rp.dividendIncome', report.dividends.beforeTaxUah],
    ['rp.total', report.totalTaxUah],
  ] as const
  return (
    <>
      <dl className="perf-metrics">
        {metrics.map(([label, value]) => (
          <div key={label}>
            <dt>{t(label)}</dt>
            <dd>{money(value)} UAH</dd>
          </div>
        ))}
      </dl>
      {report.years.map((year) => (
        <div key={year.year}>
          <h3>{t('rp.taxYear', { year: year.year })}</h3>
          <TaxTable year={year} />
        </div>
      ))}
      {loss && <p>{loss}</p>}
      <p className="perf-note">
        {t('rp.rules')}{' '}
        <a href="https://bank.gov.ua/ua/open-data">{t('tr.attribution')}</a>
      </p>
      <h3>{t('rp.totals')}</h3>
      <TotalsTable
        report={report}
        portfolios={several ? report.portfolios : []}
      />
    </>
  )
}

function Report({
  report,
  portfolio,
  tab,
  onTab,
}: {
  report: TaxReport
  portfolio: Portfolio | null
  tab: string
  onTab: (tab: string) => void
}) {
  const { t, day } = useBalanceFormat()
  const { money } = useAmounts()
  const texts = { t, day, money }
  const title = reportTitle(report, texts)
  const heading = useRef<HTMLHeadingElement>(null)
  // Screen readers announce the new report. The page itself does not move.
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])
  const several = !portfolio
  const { portfolios, assetSales, assetDividends } = report
  const rows = (kind: 'sales' | 'dividends') => ({
    id: kind,
    label: countText(kind, portfolios, t),
    content: (
      <PortfolioRows kind={kind} portfolios={portfolios} named={several} />
    ),
  })
  const tabs = [
    {
      id: 'summary',
      label: t('rp.summary'),
      content: <Summary report={report} several={several} />,
    },
    ...(assetSales.length
      ? [
          {
            id: 'assets',
            label: t('rp.byAsset'),
            content: <AssetSales years={assetSales} />,
          },
          rows('sales'),
        ]
      : []),
    ...(assetDividends.length
      ? [
          {
            id: 'dividend-assets',
            label: t('rp.dividendsByAsset'),
            content: <AssetDividends years={assetDividends} />,
          },
          rows('dividends'),
        ]
      : []),
  ]
  return (
    <section className="portfolio-panel">
      <div className="ledger-heading">
        <h2 ref={heading} tabIndex={-1}>
          {title}
        </h2>
        <Button
          variant="secondary"
          onClick={() => {
            const name = portfolio?.name ?? null
            saveFile(
              taxReportFile(report, texts, name),
              taxReportFileName(report, texts, name),
            )
          }}
        >
          {t('rp.download')}
        </Button>
      </div>
      {periodNotes(report, texts).map((note) => (
        <p key={note} className="perf-warning">
          {note}
        </p>
      ))}
      {portfolios.map((item) => {
        const notes = dividendNotes(report, item, texts)
        return notes.length > 0 ? (
          <p key={item.id} className={dividendNotesClass(report, item)}>
            {several && item.name + ': '}
            {notes.join(' ')}{' '}
            {!item.isArchived && (
              <Link to={'/portfolios/' + item.id + '/cash/import'}>
                {t('ci.title')}
              </Link>
            )}
          </p>
        ) : null
      })}
      {report.years.length ? (
        <Tabs
          label={title}
          tabs={tabs}
          open={tab}
          onOpen={onTab}
          aside={<ExactAmounts />}
        />
      ) : (
        <p>{t('rp.nothing')}</p>
      )}
    </section>
  )
}

function Workspace({ portfolio }: { portfolio: Portfolio | null }) {
  const [shown, setShown] = useState<{
    period: Period
    result: TaxReportResult
  } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // The next report opens on the same tab.
  const [tab, setTab] = useState('')
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  async function generate(period: Period) {
    request.current?.abort()
    const current = new AbortController()
    request.current = current
    setBusy(true)
    setError('')
    try {
      const result = readTaxReport(
        await getApiJson(taxReportPath(period, portfolio?.id), current.signal),
      )
      if (current.signal.aborted) return
      setShown({ period, result })
    } catch (reason) {
      if (current.signal.aborted) return
      setShown(null)
      setError(taxReportError(reason))
    }
    setBusy(false)
  }
  const result = shown?.result
  return (
    <>
      <ApiRead
        path={taxYearsPath}
        parse={readTaxYears}
        errorKey={taxReportError}
      >
        {(years) => (
          <PeriodForm
            years={years}
            busy={busy}
            onGenerate={(period) => void generate(period)}
          />
        )}
      </ApiRead>
      <Message>{error}</Message>
      {shown && result!.missingRates.length > 0 && (
        <NoNbuRates
          missing={result!.missingRates}
          onChange={() => void generate(shown.period)}
        />
      )}
      {result && result.yearsWithoutTaxRates.length > 0 && (
        <NoTaxRates years={result.yearsWithoutTaxRates} />
      )}
      {result?.report && (
        <Report
          key={result.report.generatedAtUtc}
          report={result.report}
          portfolio={portfolio}
          tab={tab}
          onTab={setTab}
        />
      )}
    </>
  )
}

const pageClass =
  'page portfolio-page trade-workspace ledger-page performance tax-report'
/** The tax of all portfolios together, as a tax return needs it. */
export function TaxReportPage() {
  const { t } = useTranslation()
  return (
    <section className={pageClass}>
      <h1>{t('rp.all')}</h1>
      <p>{t('rp.intro')}</p>
      <Workspace portfolio={null} />
    </section>
  )
}
export function PortfolioTaxReportPage() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  return (
    <section className={pageClass}>
      {isPortfolioId(id) ? (
        <ApiRead key={id} path={'/api/portfolios/' + id} parse={readPortfolio}>
          {(portfolio) => (
            <>
              <Link
                className="portfolio-back"
                to={'/portfolios/' + portfolio.id}
              >
                {portfolio.name}
              </Link>
              <h1>{t('rp.title')}</h1>
              <p>{t('rp.intro')}</p>
              <p>
                {t('rp.oneHelp')} <Link to="/tax-report">{t('rp.all')}</Link>
              </p>
              <Workspace portfolio={portfolio} />
            </>
          )}
        </ApiRead>
      ) : (
        <h1>{t('pf.missing')}</h1>
      )}
    </section>
  )
}
