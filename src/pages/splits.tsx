import { useState } from 'react'
import { Link, Route, Routes, useNavigate, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/context'
import { ApiRead } from '../components/api-read'
import { Button } from '../components/ui/button'
import { isPortfolioId, pageSize } from '../api/portfolios'
import {
  displayDecimal,
  inputDecimal,
  readInstrument,
  type Instrument,
} from '../api/trading'
import {
  ledgerError,
  readSplit,
  splitPage,
  validRatio,
  type Split,
} from '../api/holdings'
import { newYorkTime, splitDay, splitStart } from '../api/split-day'
import { AssetCatalog } from './trading/asset-catalog'
import { Field, Message, Pager } from './trading/controls'
import { InstrumentPicker } from './trading/instruments'
import { useTradePost } from './trading/use-trade-post'
import { useBalanceFormat } from './use-balance-format'

export function SplitCatalogPage() {
  const navigate = useNavigate(),
    { t } = useTranslation(),
    { account } = useAuth()
  const open = (row: Instrument) =>
    void navigate('/instruments/' + row.id + '/splits')
  return (
    <section className="page portfolio-page trade-workspace ledger-page">
      <h1>{t('hs.splits')}</h1>
      {account?.role === 'SuperAdmin' ? (
        <>
          <div className="portfolio-actions">
            <Button asChild>
              <Link to="/instruments/import">{t('ai.title')}</Link>
            </Button>
          </div>
          <AssetCatalog onAdded={open} />
        </>
      ) : (
        <div className="portfolio-panel">
          <InstrumentPicker selected={null} onSelect={open} />
        </div>
      )}
    </section>
  )
}
function SplitList({ base, admin }: { base: string; admin: boolean }) {
  const { day } = useBalanceFormat()
  const { t, i18n } = useTranslation(),
    [all, setAll] = useState(false),
    [page, setPage] = useState(1)
  const path =
    '/api' +
    base +
    '?' +
    new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
      includeSuperseded: String(all),
    })
  return (
    <>
      <h1>{t('hs.splits')}</h1>
      <div className="portfolio-panel">
        {admin && (
          <Button asChild>
            <Link to={base + '/new'}>{t('hs.addSplit')}</Link>
          </Button>
        )}
        <label className="portfolio-filter">
          <input
            type="checkbox"
            checked={all}
            onChange={(e) => {
              setAll(e.target.checked)
              setPage(1)
            }}
          />
          {t('hs.include')}
        </label>
        <ApiRead
          key={path}
          path={path}
          parse={splitPage}
          errorKey={ledgerError}
          loadingKey="tr.loading"
        >
          {(result) => (
            <>
              {!result.items.length && <p>{t('hs.noSplits')}</p>}
              <ul className="trade-list">
                {result.items.map((s) => (
                  <li key={s.id}>
                    <Link to={base + '/' + s.id}>
                      <strong>
                        {displayDecimal(s.numerator, i18n.resolvedLanguage)} :{' '}
                        {displayDecimal(s.denominator, i18n.resolvedLanguage)}
                      </strong>{' '}
                      · {day(splitDay(s.effectiveAtUtc))}
                    </Link>
                    {s.sourceReference && <span>{s.sourceReference}</span>}
                    {s.isSuperseded && <span>{t('tr.superseded')}</span>}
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
        </ApiRead>
      </div>
    </>
  )
}
type Input = {
  effectiveAt: string
  numerator: string
  denominator: string
  sourceReference: string
}
function SplitEditor({
  base,
  instrument,
  original,
}: {
  base: string
  instrument: Instrument
  original?: Split
}) {
  const { moment } = useBalanceFormat()
  const { t, i18n } = useTranslation(),
    navigate = useNavigate()
  const write = useTradePost(ledgerError)
  const [review, setReview] = useState<{ input: Input; reason: string } | null>(
    null,
  )
  const local = (v: string) => displayDecimal(v, i18n.resolvedLanguage)
  const action = original ? 'hs.saveCorrection' : 'hs.saveSplit'
  return (
    <>
      <h1>{t(original ? 'hs.correctSplit' : 'hs.addSplit')}</h1>
      <div className="portfolio-panel">
        <form
          hidden={!!review}
          className="trade-form"
          onSubmit={(e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            const value = (key: string) => String(data.get(key) ?? '').trim()
            const effectiveAt = splitStart(value('day'))
            if (!effectiveAt) {
              write.setError('hs.dateInvalid')
              return
            }
            const input = {
              effectiveAt,
              numerator: inputDecimal(
                value('numerator'),
                i18n.resolvedLanguage,
              ),
              denominator: inputDecimal(
                value('denominator'),
                i18n.resolvedLanguage,
              ),
              sourceReference: value('source'),
            }
            const reason = value('reason')
            if (!validRatio(input.numerator, input.denominator)) {
              write.setError('hs.ratioInvalid')
              return
            }
            if (!input.sourceReference || (original && !reason)) {
              write.setError('hs.sourceRequired')
              return
            }
            write.setError('')
            setReview({ input, reason })
          }}
        >
          <Field
            label="hs.splitDate"
            name="day"
            type="date"
            min="1970-01-01"
            max="9999-12-31"
            defaultValue={original && splitDay(original.effectiveAtUtc)}
            aria-describedby="split-date-help"
            required
          />
          <p id="split-date-help" className="form-help">
            {t('hs.splitDateHelp')}
          </p>
          <div className="ratio-fields">
            <Field
              label="hs.newUnits"
              name="numerator"
              inputMode="decimal"
              maxLength={29}
              defaultValue={original ? local(original.numerator) : ''}
              required
            />
            <Field
              label="hs.oldUnits"
              name="denominator"
              inputMode="decimal"
              maxLength={29}
              defaultValue={original ? local(original.denominator) : ''}
              required
            />
          </div>
          <Field
            label="hs.source"
            name="source"
            maxLength={1000}
            defaultValue={original?.sourceReference ?? ''}
            required
          />
          {original && (
            <Field label="tr.reason" name="reason" maxLength={1000} required />
          )}
          <div className="portfolio-actions">
            <Button type="submit">{t('hs.review')}</Button>
            <Link to={base + (original ? '/' + original.id : '')}>
              {t('pf.cancel')}
            </Link>
          </div>
        </form>
        {review && (
          <section>
            <h2>{t('hs.review')}</h2>
            <p>
              <strong>
                {instrument.symbol} · {instrument.name}
              </strong>
            </p>
            <dl className="trade-facts">
              {[
                [
                  'hs.ratio',
                  local(review.input.numerator) +
                    ' : ' +
                    local(review.input.denominator),
                ],
                ['hs.effective', moment(newYorkTime(review.input.effectiveAt))],
                ['hs.source', review.input.sourceReference],
                ['tr.reason', review.reason],
              ].map(
                ([key, v]) =>
                  v && (
                    <div key={key}>
                      <dt>{t(key!)}</dt>
                      <dd>{v}</dd>
                    </div>
                  ),
              )}
            </dl>
            <p>{t('hs.impact')}</p>
            <div className="portfolio-actions">
              <Button
                disabled={write.busy}
                onClick={() =>
                  void write.post(
                    '/api' +
                      base +
                      (original ? '/' + original.id + '/corrections' : ''),
                    original
                      ? { replacement: review.input, reason: review.reason }
                      : review.input,
                    readSplit,
                    (s) => void navigate(base + '/' + s.id, { replace: true }),
                  )
                }
              >
                {t(write.busy ? 'pf.busy' : action)}
              </Button>
              <Button
                variant="secondary"
                disabled={write.busy}
                onClick={() => {
                  write.setError('')
                  setReview(null)
                }}
              >
                {t('hs.edit')}
              </Button>
            </div>
          </section>
        )}
        <Message>{write.error}</Message>
      </div>
    </>
  )
}
function RecordView({
  base,
  instrument,
  admin,
  correct = false,
}: {
  base: string
  instrument: Instrument
  admin: boolean
  correct?: boolean
}) {
  const { moment } = useBalanceFormat()
  const { t, i18n } = useTranslation(),
    { splitId = '' } = useParams()
  const path = '/api' + base + '/' + splitId
  if (!isPortfolioId(splitId)) return <h1>{t('tr.missing')}</h1>
  return (
    <ApiRead
      key={path}
      path={path}
      parse={readSplit}
      errorKey={ledgerError}
      loadingKey="tr.loading"
    >
      {(s) => {
        if (
          s.instrumentId !== instrument.id ||
          s.id.toLowerCase() !== splitId.toLowerCase()
        )
          return <h1>{t('tr.missing')}</h1>
        if (correct && !admin) return <h1>{t('auth.forbidden')}</h1>
        if (correct && !s.isSuperseded)
          return (
            <SplitEditor base={base} instrument={instrument} original={s} />
          )
        return (
          <>
            <h1>{t('hs.splitDetails')}</h1>
            <section className="portfolio-panel">
              {s.isSuperseded && <p>{t('tr.superseded')}</p>}
              <dl className="trade-facts">
                {[
                  [
                    'hs.ratio',
                    displayDecimal(s.numerator, i18n.resolvedLanguage) +
                      ' : ' +
                      displayDecimal(s.denominator, i18n.resolvedLanguage),
                  ],
                  ['hs.effective', moment(newYorkTime(s.effectiveAtUtc))],
                  ['hs.source', s.sourceReference ?? t('hs.unrecorded')],
                  ['tr.actor', s.recordedByAccountId ?? t('hs.unrecorded')],
                  [
                    'hs.recorded',
                    s.recordedAtUtc
                      ? moment(s.recordedAtUtc)
                      : t('hs.unrecorded'),
                  ],
                  ['tr.reason', s.correctionReason],
                ].map(
                  ([key, v]) =>
                    v && (
                      <div key={key}>
                        <dt>{t(key!)}</dt>
                        <dd>{v}</dd>
                      </div>
                    ),
                )}
              </dl>
              <div className="portfolio-actions">
                {s.previousSplitId && (
                  <Link to={base + '/' + s.previousSplitId}>
                    {t('hs.previousRevision')}
                  </Link>
                )}
                {admin && !s.isSuperseded && (
                  <Button asChild variant="secondary">
                    <Link to={base + '/' + s.id + '/correct'}>
                      {t('hs.correctSplit')}
                    </Link>
                  </Button>
                )}
              </div>
            </section>
          </>
        )
      }}
    </ApiRead>
  )
}
function InstrumentSplits({ instrument }: { instrument: Instrument }) {
  const { t } = useTranslation(),
    { account } = useAuth()
  const admin = account?.role === 'SuperAdmin',
    base = '/instruments/' + instrument.id + '/splits'
  const back = (
    <Link className="portfolio-back" to={base}>
      {t('hs.allSplits')}
    </Link>
  )
  return (
    <>
      <Link className="portfolio-back" to="/instruments">
        {t('hs.catalog')}
      </Link>
      <p>
        {instrument.symbol} · {instrument.name}
      </p>
      {admin && (
        <div className="portfolio-actions">
          <Button asChild variant="secondary">
            <Link to={'/instruments/' + instrument.id + '/edit'}>
              {t('tr.editAsset')}
            </Link>
          </Button>
        </div>
      )}
      <Routes>
        <Route index element={<SplitList base={base} admin={admin} />} />
        <Route
          path="new"
          element={
            <>
              {back}
              {admin ? (
                <SplitEditor base={base} instrument={instrument} />
              ) : (
                <h1>{t('auth.forbidden')}</h1>
              )}
            </>
          }
        />
        <Route
          path=":splitId"
          element={
            <>
              {back}
              <RecordView base={base} instrument={instrument} admin={admin} />
            </>
          }
        />
        <Route
          path=":splitId/correct"
          element={
            <>
              {back}
              <RecordView
                base={base}
                instrument={instrument}
                admin={admin}
                correct
              />
            </>
          }
        />
        <Route path="*" element={<h1>{t('tr.missing')}</h1>} />
      </Routes>
    </>
  )
}
export function SplitsPage() {
  const { instrumentId = '' } = useParams(),
    { t } = useTranslation()
  const path = '/api/instruments/' + instrumentId
  return (
    <section className="page portfolio-page trade-workspace ledger-page">
      {isPortfolioId(instrumentId) ? (
        <ApiRead
          key={path}
          path={path}
          parse={readInstrument}
          errorKey={ledgerError}
          loadingKey="tr.loading"
        >
          {(i) => <InstrumentSplits instrument={i} />}
        </ApiRead>
      ) : (
        <h1>{t('tr.missing')}</h1>
      )}
    </section>
  )
}
