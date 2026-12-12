import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ApiRead } from '../components/api-read'
import { Button } from '../components/ui/button'
import { ReportYear } from '../components/report-year'
import { isPortfolioId } from '../api/portfolios'
import { settingsPath } from '../api/configured-tax'
import { displayDecimal, inputDecimal, type Page } from '../api/trading'
import {
  rateFields,
  readSettings,
  settingsPage,
  taxError,
  validPercent,
  type Rates,
  type Settings,
} from '../api/configured-tax'
import { Field, Pager } from './trading/controls'
import { useTradePost } from './trading/use-trade-post'

export function RatesList({ settings }: { settings: Rates }) {
  const { t, i18n } = useTranslation()
  return (
    <dl className="portfolio-metadata">
      {rateFields.map((f) => (
        <div key={f}>
          <dt>{t('tx.' + f)}</dt>
          <dd>{displayDecimal(settings[f], i18n.resolvedLanguage)}%</dd>
        </div>
      ))}
    </dl>
  )
}
function SettingsForm({
  year,
  current,
  saved,
}: {
  year: number
  current?: Settings
  saved: (s: Settings) => void
}) {
  const { t, i18n } = useTranslation(),
    write = useTradePost(taxError)
  const [values, setValues] = useState<Rates>({
    investmentIncomePercent: current?.investmentIncomePercent ?? '',
    militaryPercent: current?.militaryPercent ?? '',
    dividendIncomePercent: current?.dividendIncomePercent ?? '',
  })
  const [attempted, setAttempted] = useState(false)
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setAttempted(true)
    const firstInvalid = rateFields.find((f) => !validPercent(values[f]))
    if (firstInvalid) {
      const input = e.currentTarget.elements.namedItem(firstInvalid)
      if (input instanceof HTMLInputElement) input.focus()
      return
    }
    void write.post(
      '/api/tax-settings/' + year,
      values,
      (raw) => {
        const s = readSettings(raw)
        if (s.taxYear !== year) throw Error('Unexpected settings year')
        return s
      },
      saved,
    )
  }
  return (
    <form className="portfolio-panel trade-form" onSubmit={submit} noValidate>
      <h2>{t('tx.edit', { year })}</h2>
      <p id="rate-help">{t('tx.rateHelp')}</p>
      {rateFields.map((f) => (
        <Field
          key={f}
          name={f}
          label={'tx.' + f}
          required
          inputMode="decimal"
          maxLength={21}
          value={displayDecimal(values[f], i18n.resolvedLanguage)}
          disabled={write.busy}
          aria-invalid={(attempted && !validPercent(values[f])) || undefined}
          aria-describedby={
            attempted && !validPercent(values[f])
              ? 'rate-error rate-help'
              : 'rate-help'
          }
          onChange={(e) =>
            setValues({
              ...values,
              [f]: inputDecimal(e.target.value, i18n.resolvedLanguage),
            })
          }
        />
      ))}
      <p>{t('tx.dividends')}</p>
      <Button type="submit" disabled={write.busy}>
        {t('tx.saveSettings')}
      </Button>
      {attempted && rateFields.some((f) => !validPercent(values[f])) && (
        <p id="rate-error" role="alert">
          {t('tx.invalidRates')}
        </p>
      )}
      {write.error && <p role="alert">{t(write.error)}</p>}
    </form>
  )
}

function SettingsHistory({
  first,
  year,
}: {
  first: Page<Settings>
  year: number
}) {
  const { t, i18n } = useTranslation(),
    [page, setPage] = useState(1)
  function rows(data: Page<Settings>) {
    if (data.page !== page || data.items.some((s) => s.taxYear !== year))
      return <p role="alert">{t('tx.unavailable')}</p>
    return (
      <>
        {data.items.length === 0 && <p>{t('tx.noSettings', { year })}</p>}
        <ul className="ledger-records">
          {data.items.map((s) => (
            <li key={s.id}>
              <strong>
                {new Date(s.createdAtUtc).toLocaleString(i18n.resolvedLanguage)}
              </strong>{' '}
              {s.id === first.items[0]?.id && t('tx.latest')}
              <RatesList settings={s} />
              <small>{s.id}</small>
            </li>
          ))}
        </ul>
        <Pager page={data.page} totalCount={data.totalCount} onPage={setPage} />
      </>
    )
  }
  const path = settingsPath(year, page)
  return (
    <section className="portfolio-panel">
      <h2>{t('tx.revisions')}</h2>
      {page === 1 ? (
        rows(first)
      ) : (
        <ApiRead
          key={path}
          path={path}
          parse={settingsPage}
          errorKey={taxError}
        >
          {rows}
        </ApiRead>
      )}
    </section>
  )
}
function SettingsYear({ year }: { year: number }) {
  const { t } = useTranslation(),
    [saved, setSaved] = useState('')
  const confirmation = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (saved) confirmation.current?.focus()
  }, [saved])
  return (
    <>
      {saved && (
        <p role="status" ref={confirmation} tabIndex={-1}>
          {t('tx.saved', { year })}
        </p>
      )}
      <ApiRead
        key={year + saved}
        path={settingsPath(year, 1)}
        parse={settingsPage}
        errorKey={taxError}
      >
        {(data) =>
          data.page !== 1 || data.items.some((s) => s.taxYear !== year) ? (
            <p role="alert">{t('tx.unavailable')}</p>
          ) : (
            <>
              <SettingsForm
                year={year}
                current={data.items[0]}
                saved={(s) => setSaved(s.id)}
              />
              <SettingsHistory first={data} year={year} />
            </>
          )
        }
      </ApiRead>
    </>
  )
}
export function TaxSettingsPage() {
  const { t } = useTranslation(),
    navigate = useNavigate(),
    location = useLocation(),
    params = useParams()
  const now = new Date().getUTCFullYear(),
    year = Number(params.year ?? now - 1)
  const source = location.state
  const fromDraft =
    source?.year === year &&
    typeof source?.portfolioId === 'string' &&
    isPortfolioId(source.portfolioId) &&
    typeof source?.draftId === 'string' &&
    isPortfolioId(source.draftId)
  return (
    <section className="page portfolio-page trade-workspace ledger-page">
      <h1>{t('rp.settings')}</h1>
      {fromDraft && (
        <Link
          to={
            '/portfolios/' +
            source.portfolioId +
            '/tax-reports/' +
            source.draftId
          }
        >
          {t('tx.backDraft')}
        </Link>
      )}
      <div className="portfolio-panel ledger-filter">
        <ReportYear
          year={year}
          onChange={(y) => navigate('/tax-settings/' + y)}
        />
        <p>{t('tx.accountRates')}</p>
      </div>
      {Number.isInteger(year) && year >= 2000 && year <= now ? (
        <SettingsYear key={year} year={year} />
      ) : (
        <p role="alert">{t('rp.InvalidInput')}</p>
      )}
    </section>
  )
}
