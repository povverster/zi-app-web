import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ApiRead } from '../components/api-read'
import { Button } from '../components/ui/button'
import { AmountTable } from '../components/ledger-money'
import { ReportYear } from '../components/report-year'
import { Tabs } from '../components/tabs'
import { displayDecimal, inputDecimal, type Page } from '../api/trading'
import {
  rateFields,
  readSettings,
  settingsPage,
  settingsPath,
  taxError,
  validPercent,
  type Rates,
  type Settings,
} from '../api/tax-settings'
import { readTaxYears, taxYearsPath } from '../api/tax-report'
import { Field } from './trading/controls'
import { useTradePost } from './trading/use-trade-post'
import { firstPage } from '../api/paging'
import { Pager } from '../components/pager'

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
      <p id="rate-help">{t('tx.rateHelp')}</p>
      <div className="form-fields three-fields">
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
      </div>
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
    [paging, setPaging] = useState(firstPage)
  function rows(data: Page<Settings>) {
    if (data.page !== paging.page || data.items.some((s) => s.taxYear !== year))
      return <p role="alert">{t('tx.unavailable')}</p>
    return (
      <>
        {data.items.length === 0 && <p>{t('tx.noSettings', { year })}</p>}
        {data.items.length > 0 && (
          <AmountTable caption={t('tx.revisions', { total: data.totalCount })}>
            <thead>
              <tr>
                <th scope="col">{t('tx.savedAt')}</th>
                {rateFields.map((f) => (
                  <th scope="col" key={f}>
                    {t('tx.' + f)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.items.map((s) => (
                <tr key={s.id}>
                  <th scope="row">
                    {new Date(s.createdAtUtc).toLocaleString(
                      i18n.resolvedLanguage,
                    )}
                    {s.id === first.items[0]?.id && (
                      <small>{t('tx.latest')}</small>
                    )}
                  </th>
                  {rateFields.map((f) => (
                    <td key={f}>
                      {displayDecimal(s[f], i18n.resolvedLanguage)}%
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </AmountTable>
        )}
        <Pager {...paging} totalCount={data.totalCount} onPaging={setPaging} />
      </>
    )
  }
  const path = settingsPath(year, paging)
  return (
    <section className="portfolio-panel lot-table">
      {paging === firstPage ? (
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
    [saved, setSaved] = useState(''),
    [tab, setTab] = useState('')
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
        path={settingsPath(year)}
        parse={settingsPage}
        errorKey={taxError}
      >
        {(data) =>
          data.page !== 1 || data.items.some((s) => s.taxYear !== year) ? (
            <p role="alert">{t('tx.unavailable')}</p>
          ) : (
            <Tabs
              label={t('rp.settings')}
              open={tab}
              onOpen={setTab}
              tabs={[
                {
                  id: 'rates',
                  label: t('tx.edit', { year }),
                  content: (
                    <SettingsForm
                      year={year}
                      current={data.items[0]}
                      saved={(s) => setSaved(s.id)}
                    />
                  ),
                },
                {
                  id: 'history',
                  label: t('tx.revisions', { total: data.totalCount }),
                  content: <SettingsHistory first={data} year={year} />,
                },
              ]}
            />
          )
        }
      </ApiRead>
    </>
  )
}
export function TaxSettingsPage() {
  const { t } = useTranslation(),
    navigate = useNavigate(),
    params = useParams()
  const now = new Date().getUTCFullYear(),
    year = Number(params.year ?? now - 1)
  return (
    <section className="page portfolio-page trade-workspace ledger-page">
      <h1>{t('rp.settings')}</h1>
      <p className="intro-copy">{t('tx.accountRates')}</p>
      <div className="page-filter">
        <ApiRead path={taxYearsPath} parse={readTaxYears} errorKey={taxError}>
          {(years) => (
            <ReportYear
              year={year}
              years={years}
              onChange={(y) => navigate('/tax-settings/' + y)}
            />
          )}
        </ApiRead>
      </div>
      {Number.isInteger(year) && year >= 2000 && year <= now ? (
        <SettingsYear key={year} year={year} />
      ) : (
        <p role="alert">{t('rp.InvalidInput')}</p>
      )}
    </section>
  )
}
