import { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Trash2 } from 'lucide-react'
import { ApiError, writeApiJson } from '../api/client'
import { portfolioError } from '../api/portfolios'
import { hasMoment } from '../api/zone-time'
import {
  kinds,
  readCash,
  type Statement,
  type Movement,
} from '../api/performance'
import {
  validAmount,
  brokerInstant,
  displayDecimal,
  readInstrument,
} from '../api/trading'
import { periodsWith, type Period } from '../api/periods'
import { Button } from '../components/ui/button'
import { ApiRead } from '../components/api-read'
import { CashMovements } from '../components/cash-movements'
import { PeriodMenu } from '../components/period-menu'
import { MomentFields } from './moment-fields'
import { Field, TradeRead } from './trading/controls'
import { InstrumentPicker } from './trading/instruments'

function TimeField({
  label,
  value,
  change,
  optional = false,
}: {
  label: string
  value: string
  change: (v: string) => void
  optional?: boolean
}) {
  const { t } = useTranslation()
  return (
    <fieldset className="perf-time">
      <legend>{t('perf.' + label)}</legend>
      <MomentFields value={value} onChange={change} optional={optional} />
    </fieldset>
  )
}
/** People cannot edit these movements, only look them up and remove them. */
function ImportedMovements({
  rows,
  archived,
  onRemove,
  onRemoveAll,
}: {
  rows: Movement[]
  archived: boolean
  onRemove: (row: Movement) => void
  onRemoveAll: () => void
}) {
  const { t } = useTranslation()
  const [period, setPeriod] = useState<Period | null>(null)
  // The list shows the days in UTC too.
  const day = (row: Movement) =>
    new Date(row.effectiveAt).toISOString().slice(0, 10)
  const shown = period
    ? rows.filter((row) => day(row) >= period.from && day(row) <= period.to)
    : rows
  return (
    <details className="perf-imported">
      <summary>{t('perf.imported', { total: rows.length })}</summary>
      <p className="perf-note">{t('perf.importedHelp')}</p>
      {/* The statement of an archived portfolio has no working buttons. */}
      {!archived && (
        <PeriodMenu
          value={period}
          periods={periodsWith(rows.map(day))}
          onChange={setPeriod}
        />
      )}
      {shown.length === 0 && <p>{t('pd.none')}</p>}
      <CashMovements
        rows={shown.map((m) => ({
          kind: m.kind,
          symbol: m.symbol ?? null,
          effectiveAtUtc: m.effectiveAt,
          amountUsd: m.amountUsd,
          deductedUsd: m.deductedUsd ?? '0',
          brokerOperationIds: m.brokerOperationIds ?? null,
        }))}
        action={(n) =>
          !archived && (
            <Button variant="secondary" onClick={() => onRemove(shown[n]!)}>
              <Trash2 size={16} />
              {t('perf.remove')}
            </Button>
          )
        }
      />
      {!archived && (
        <Button variant="secondary" onClick={onRemoveAll}>
          <Trash2 size={16} />
          {t('perf.removeImported')}
        </Button>
      )}
    </details>
  )
}
function CashForm({
  initial,
  path,
  archived,
  onSave,
  reload,
}: {
  initial: Statement
  path: string
  archived: boolean
  onSave: () => void
  reload: () => void
}) {
  const { t, i18n } = useTranslation()
  const [form, setForm] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [pick, setPick] = useState<number | null>(null)
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])
  function patch(index: number, values: Partial<Movement>) {
    setForm((current) => ({
      ...current,
      movements: current.movements.map((m, i) =>
        i === index ? { ...m, ...values } : m,
      ),
    }))
  }
  function money(label: string, value: string, change: (v: string) => void) {
    return (
      <Field
        label={'perf.' + label}
        inputMode="decimal"
        required
        maxLength={29}
        value={displayDecimal(value, i18n.resolvedLanguage)}
        onChange={(e) => change(e.target.value.replace(',', '.'))}
      />
    )
  }
  async function save() {
    if (archived || pending.current) return
    const {
      openingAt,
      openingUsd,
      flowsConfirmedThrough,
      dividendsConfirmedThrough,
      movements,
    } = form
    if (
      !validAmount(openingUsd, true) ||
      !brokerInstant.test(openingAt) ||
      [flowsConfirmedThrough, dividendsConfirmedThrough].some(
        (v) => hasMoment(v) && !brokerInstant.test(v),
      ) ||
      movements.some(
        (m) =>
          !brokerInstant.test(m.effectiveAt) ||
          (!m.brokerOperationIds && !validAmount(m.amountUsd)),
      )
    ) {
      setError('perf.invalid')
      return
    }
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setError('')
    try {
      const saved = readCash(
        await writeApiJson(
          'PUT',
          path,
          {
            ...form,
            flowsConfirmedThrough: hasMoment(flowsConfirmedThrough)
              ? flowsConfirmedThrough
              : null,
            dividendsConfirmedThrough: hasMoment(dividendsConfirmedThrough)
              ? dividendsConfirmedThrough
              : null,
          },
          { signal: controller.signal },
        ),
      )
      if (saved.expectedRevision !== initial.expectedRevision + 1)
        throw new Error('Unexpected revision')
      if (!controller.signal.aborted) onSave()
    } catch (err) {
      if (controller.signal.aborted) return
      if (err instanceof ApiError && err.status === 409)
        setError('perf.conflict')
      else if (err instanceof ApiError && err.status === 400 && !err.code)
        setError('perf.invalid')
      else setError(portfolioError(err, true))
    } finally {
      pending.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  if (archived && !initial.expectedRevision)
    return <p>{t('perf.MissingOpeningCash')}</p>
  const entries = form.movements.map((m, i) => ({ m, i }))
  const imported = entries.filter(({ m }) => m.brokerOperationIds)
  const manual = entries.filter(({ m }) => !m.brokerOperationIds)
  const keep = (rows: Movement[]) => setForm({ ...form, movements: rows })
  return (
    <>
      <h2>
        {t('perf.statement')}{' '}
        {initial.expectedRevision > 0 &&
          ' · ' + t('perf.revision', { n: initial.expectedRevision })}
      </h2>
      <p className="perf-note">{t('perf.timeHelp')}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        <fieldset
          disabled={archived || busy || pick !== null}
          className="perf-editor"
        >
          <div className="perf-inputs">
            <TimeField
              label="openingAt"
              value={form.openingAt}
              change={(openingAt) => setForm({ ...form, openingAt })}
            />
            {money('opening', form.openingUsd, (openingUsd) =>
              setForm({ ...form, openingUsd }),
            )}
          </div>
          <h3>{t('perf.movements')}</h3>
          <p className="perf-note">{t('perf.movementsHelp')}</p>
          {imported.length > 0 && (
            <ImportedMovements
              rows={imported.map(({ m }) => m)}
              archived={archived}
              onRemove={(row) => keep(form.movements.filter((m) => m !== row))}
              onRemoveAll={() => keep(manual.map(({ m }) => m))}
            />
          )}
          {manual.map(({ m, i }, n) => (
            <fieldset key={i} className="perf-row">
              <legend>{t('perf.entry', { n: n + 1 })}</legend>
              <div className="perf-inputs">
                <label className="field">
                  <span>{t('perf.kind')}</span>
                  <select
                    value={m.kind}
                    onChange={(e) =>
                      patch(i, {
                        kind: e.target.value as Movement['kind'],
                        instrumentId: null,
                      })
                    }
                  >
                    {kinds.map((k) => (
                      <option key={k} value={k}>
                        {t('perf.' + k)}
                      </option>
                    ))}
                  </select>
                </label>
                {money('amount', m.amountUsd, (amountUsd) =>
                  patch(i, { amountUsd }),
                )}
                <MomentFields
                  value={m.effectiveAt}
                  onChange={(effectiveAt) => patch(i, { effectiveAt })}
                />
              </div>
              <div className="portfolio-actions">
                {m.instrumentId && (
                  <TradeRead
                    path={'/api/instruments/' + m.instrumentId}
                    parse={readInstrument}
                  >
                    {(instrument) => <strong>{instrument.symbol}</strong>}
                  </TradeRead>
                )}
                {m.kind === 'NetDividend' && !archived && (
                  <Button
                    variant="secondary"
                    onClick={() =>
                      m.instrumentId
                        ? patch(i, { instrumentId: null })
                        : setPick(i)
                    }
                  >
                    {t(m.instrumentId ? 'perf.unlink' : 'perf.instrument')}
                  </Button>
                )}
                {!archived && (
                  <Button
                    variant="secondary"
                    onClick={() =>
                      keep(form.movements.filter((row) => row !== m))
                    }
                  >
                    <Trash2 size={16} />
                    {t('perf.remove')}
                  </Button>
                )}
              </div>
            </fieldset>
          ))}
          {!archived && (
            <Button
              variant="secondary"
              onClick={() =>
                setForm({
                  ...form,
                  movements: [
                    ...form.movements,
                    {
                      kind: 'Deposit',
                      effectiveAt: '',
                      amountUsd: '',
                      instrumentId: null,
                    },
                  ],
                })
              }
            >
              <Plus size={16} />
              {t('perf.add')}
            </Button>
          )}
          <h3>{t('perf.coverage')}</h3>
          <p className="perf-note">{t('perf.coverageHelp')}</p>
          <div className="perf-inputs perf-coverage">
            {(
              ['flowsConfirmedThrough', 'dividendsConfirmedThrough'] as const
            ).map((key) => (
              <TimeField
                key={key}
                label={key}
                value={form[key]}
                optional
                change={(v) => setForm({ ...form, [key]: v })}
              />
            ))}
          </div>
          {!archived && (
            <Button type="submit" disabled={error === 'perf.conflict'}>
              {t(busy ? 'pf.busy' : 'perf.save')}
            </Button>
          )}
        </fieldset>
      </form>
      {pick !== null && (
        <div className="perf-picker">
          <h3>
            {t('perf.entry', {
              n: manual.findIndex(({ i }) => i === pick) + 1,
            })}
          </h3>
          <InstrumentPicker
            selected={null}
            onSelect={(instrument) => {
              patch(pick, { instrumentId: instrument.id })
              setPick(null)
            }}
          />
          <Button variant="secondary" onClick={() => setPick(null)}>
            {t('pf.cancel')}
          </Button>
        </div>
      )}
      {error && <p role="alert">{t(error)}</p>}
      {error === 'perf.conflict' && (
        <>
          <details>
            <summary>{t('perf.review')}</summary>
            <ApiRead path={path} parse={readCash}>
              {(latest) => (
                <CashForm
                  initial={latest}
                  path={path}
                  archived
                  onSave={onSave}
                  reload={reload}
                />
              )}
            </ApiRead>
          </details>
          <Button variant="secondary" onClick={reload}>
            {t('perf.reload')}
          </Button>
        </>
      )}
    </>
  )
}

export function CashEditor({
  path,
  archived,
  onSave,
}: {
  path: string
  archived: boolean
  onSave: () => void
}) {
  const [attempt, setAttempt] = useState(0)
  return (
    <section className="portfolio-panel">
      <ApiRead key={attempt} path={path} parse={readCash}>
        {(initial) => (
          <CashForm
            initial={initial}
            path={path}
            archived={archived}
            onSave={onSave}
            reload={() => setAttempt((n) => n + 1)}
          />
        )}
      </ApiRead>
    </section>
  )
}
