import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import {
  annualPath,
  annualError,
  readSummary,
  readInventory,
  inventoryPath,
  coverageStates,
  validAnnualAmount,
  validClaim,
  type Selection,
  type Coverage,
  type External,
  type Claim,
} from '../api/annual-summary'
import type { Portfolio } from '../api/portfolios'
import { inputDecimal, displayDecimal } from '../api/trading'
import { ApiRead } from '../components/api-read'
import { ReportYear } from '../components/report-year'
import { Button } from '../components/ui/button'
import { Field } from './trading/controls'
import { useTradePost } from './trading/use-trade-post'
import { AnnualSources } from './annual-sources'

function CoverageField({
  label,
  value,
  onChange,
}: {
  label: string
  value: Coverage
  onChange: (v: Coverage) => void
}) {
  const { t } = useTranslation()
  return (
    <label className="field">
      <span>{t(label)}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as Coverage)}
      >
        {coverageStates.map((v) => (
          <option key={v} value={v}>
            {t('an.' + v)}
          </option>
        ))}
      </select>
    </label>
  )
}
const blankExternal = (): External => ({
  reference: '',
  description: '',
  coverage: '',
  profitUah: '',
  evidenceReference: '',
})
const blankClaim = (year: number): Claim => ({
  originYear: year - 1,
  amountUah: '',
  previouslyUsedUah: '',
  evidenceReference: '',
})
function CreateForm({
  year,
  inventory,
}: {
  year: number
  inventory: Portfolio[]
}) {
  const { t, i18n } = useTranslation(),
    navigate = useNavigate(),
    write = useTradePost(annualError)
  const [selections, setSelections] = useState<Selection[]>([]),
    [outside, setOutside] = useState<Coverage>('Unknown'),
    [prior, setPrior] = useState<Coverage>('Unknown')
  const [investments, setInvestments] = useState<External[]>([blankExternal()]),
    [claims, setClaims] = useState<Claim[]>([blankClaim(year)])
  const [checked, setChecked] = useState(false),
    [overlap, setOverlap] = useState(false),
    [invalid, setInvalid] = useState(false)
  const language = i18n.resolvedLanguage
  function invalidate() {
    setChecked(false)
    setOverlap(false)
    setInvalid(false)
    write.setError('')
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    const externalInvestments = outside === 'Provided' ? investments : []
    const priorLossClaims = prior === 'Provided' ? claims : []
    const references = externalInvestments.map((r) =>
      r.reference.trim().toUpperCase(),
    )
    if (
      !checked ||
      !overlap ||
      new Set(references).size !== references.length ||
      externalInvestments.some(
        (r) =>
          !validAnnualAmount(r.profitUah, true) ||
          ![r.description, r.reference, r.coverage, r.evidenceReference].every(
            (x) => x.trim(),
          ),
      ) ||
      priorLossClaims.some((c) => !validClaim(c, year))
    ) {
      setInvalid(true)
      return
    }
    void write.post(
      annualPath,
      {
        taxYear: year,
        reports: selections.map((s) => ({
          ...s,
          brokerAccountReference: s.brokerAccountReference?.trim() || null,
        })),
        externalCoverage: outside,
        externalInvestments,
        priorLossCoverage: prior,
        priorLossClaims,
        portfolioCoverageConfirmed: checked,
        noOverlapConfirmed: overlap,
      },
      readSummary,
      (s) => navigate('/annual-summaries/' + s.id),
    )
  }
  return (
    <form onSubmit={submit}>
      <fieldset disabled={write.busy} className="annual-form">
        <legend className="sr-only">{t('an.create')}</legend>
        <AnnualSources
          year={year}
          inventory={inventory}
          selections={selections}
          onChange={(s) => {
            invalidate()
            setSelections(s)
          }}
        />
        <section className="portfolio-panel annual-section">
          <h2>{t('an.external')}</h2>
          <CoverageField
            label="an.externalCoverage"
            value={outside}
            onChange={(s) => {
              invalidate()
              setOutside(s)
            }}
          />
          {outside === 'Provided' && (
            <>
              {investments.map((row, i) => (
                <fieldset className="annual-entry" key={i}>
                  <legend>{t('an.entry', { n: i + 1 })}</legend>
                  {(
                    [
                      'reference',
                      'description',
                      'coverage',
                      'profitUah',
                      'evidenceReference',
                    ] as const
                  ).map((f) => (
                    <Field
                      key={f}
                      label={'an.' + f}
                      required
                      maxLength={
                        {
                          reference: 200,
                          description: 500,
                          coverage: 500,
                          profitUah: 30,
                          evidenceReference: 1000,
                        }[f]
                      }
                      inputMode={f === 'profitUah' ? 'decimal' : 'text'}
                      value={
                        f === 'profitUah'
                          ? displayDecimal(row[f], language)
                          : row[f]
                      }
                      onChange={(e) => {
                        invalidate()
                        setInvestments(
                          investments.map((x, j) =>
                            j !== i
                              ? x
                              : {
                                  ...x,
                                  [f]:
                                    f === 'profitUah'
                                      ? inputDecimal(e.target.value, language)
                                      : e.target.value,
                                },
                          ),
                        )
                      }}
                    />
                  ))}
                  {investments.length > 1 && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        invalidate()
                        setInvestments(investments.filter((_, j) => i !== j))
                      }}
                    >
                      {t('an.remove')}
                    </Button>
                  )}
                </fieldset>
              ))}
              <Button
                variant="secondary"
                disabled={investments.length >= 100}
                onClick={() => {
                  invalidate()
                  setInvestments([...investments, blankExternal()])
                }}
              >
                {t('an.addExternal')}
              </Button>
            </>
          )}
        </section>
        <section className="portfolio-panel annual-section">
          <h2>{t('an.claims')}</h2>
          <p>{t('an.claimHelp')}</p>
          <CoverageField
            label="an.priorCoverage"
            value={prior}
            onChange={(s) => {
              invalidate()
              setPrior(s)
            }}
          />
          {prior === 'Provided' && (
            <>
              {claims.map((row, i) => (
                <fieldset className="annual-entry" key={i}>
                  <legend>{t('an.entry', { n: i + 1 })}</legend>
                  <Field
                    label="an.originYear"
                    type="number"
                    min={2000}
                    max={year - 1}
                    required
                    value={row.originYear || ''}
                    onChange={(e) => {
                      invalidate()
                      setClaims(
                        claims.map((x, j) =>
                          j !== i
                            ? x
                            : { ...x, originYear: Number(e.target.value) },
                        ),
                      )
                    }}
                  />
                  {(
                    [
                      'amountUah',
                      'previouslyUsedUah',
                      'evidenceReference',
                    ] as const
                  ).map((f) => (
                    <Field
                      key={f}
                      label={'an.' + f}
                      required
                      maxLength={f === 'evidenceReference' ? 1000 : 29}
                      inputMode={f === 'evidenceReference' ? 'text' : 'decimal'}
                      value={
                        f === 'evidenceReference'
                          ? row[f]
                          : displayDecimal(row[f], language)
                      }
                      onChange={(e) => {
                        invalidate()
                        setClaims(
                          claims.map((x, j) =>
                            j !== i
                              ? x
                              : {
                                  ...x,
                                  [f]:
                                    f === 'evidenceReference'
                                      ? e.target.value
                                      : inputDecimal(e.target.value, language),
                                },
                          ),
                        )
                      }}
                    />
                  ))}
                  {claims.length > 1 && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        invalidate()
                        setClaims(claims.filter((_, j) => i !== j))
                      }}
                    >
                      {t('an.remove')}
                    </Button>
                  )}
                </fieldset>
              ))}
              <Button
                variant="secondary"
                disabled={claims.length >= 50}
                onClick={() => {
                  invalidate()
                  setClaims([...claims, blankClaim(year)])
                }}
              >
                {t('an.addClaim')}
              </Button>
            </>
          )}
        </section>
        <section className="portfolio-panel annual-section">
          <h2>{t('an.review')}</h2>
          <label className="annual-choice">
            <input
              type="checkbox"
              checked={checked}
              required
              onChange={(e) => setChecked(e.target.checked)}
            />
            {t('an.confirmCoverage')}
          </label>
          <label className="annual-choice">
            <input
              type="checkbox"
              checked={overlap}
              required
              onChange={(e) => setOverlap(e.target.checked)}
            />
            {t('an.confirmOverlap')}
          </label>
          {invalid && <p role="alert">{t('an.InvalidInput')}</p>}
          {write.error && <p role="alert">{t(write.error)}</p>}
          <Button type="submit">{t('an.save')}</Button>
        </section>
      </fieldset>
    </form>
  )
}
export function AnnualCreate() {
  const { t } = useTranslation(),
    [params, setParams] = useSearchParams()
  // A summary is usually prepared for the year that has just ended.
  const now = new Date().getUTCFullYear(),
    year = Number(params.get('year') ?? now - 1)
  return (
    <>
      <Link className="portfolio-back" to="/annual-summaries">
        {t('an.history')}
      </Link>
      <h1>{t('an.create')}</h1>
      <p className="intro-copy">{t('an.scope')}</p>
      <div className="portfolio-panel ledger-filter">
        <ReportYear
          year={year}
          onChange={(y) => setParams({ year: String(y) })}
        />
      </div>
      {Number.isInteger(year) && year >= 2000 && year <= now ? (
        <ApiRead
          path={inventoryPath(1)}
          parse={readInventory}
          errorKey={annualError}
        >
          {/* Every entry belongs to one year, so another year starts empty. */}
          {(items) => <CreateForm key={year} year={year} inventory={items} />}
        </ApiRead>
      ) : (
        <p role="alert">{t('rp.InvalidInput')}</p>
      )}
    </>
  )
}
