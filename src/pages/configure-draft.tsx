import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import type { Draft } from '../api/reports'
import {
  settingsPage,
  readConfigured,
  taxError,
  type Settings,
} from '../api/configured-tax'
import { type Page } from '../api/trading'
import { ApiRead } from '../components/api-read'
import { useAmounts } from '../components/amounts'
import { Button } from '../components/ui/button'
import { RatesList } from './tax-settings'
import { settingsPath } from '../api/configured-tax'
import { Pager } from './trading/controls'
import { useTradePost } from './trading/use-trade-post'

function ChooseRevision({
  data,
  draft,
  onPage,
}: {
  data: Page<Settings>
  draft: Draft
  onPage: (n: number) => void
}) {
  const { money } = useAmounts()
  const { t, i18n } = useTranslation(),
    navigate = useNavigate(),
    write = useTradePost(taxError)
  const [id, setId] = useState('')
  const chosen = data.items.find((s) => s.id === id)
  const base = '/portfolios/' + draft.portfolioId + '/configured-tax-reports'
  function save() {
    if (!chosen) return
    void write.post(
      '/api' + base,
      { sourceReportId: draft.id, settingsId: chosen.id },
      (raw) => {
        const report = readConfigured(raw)
        if (
          report.portfolioId !== draft.portfolioId ||
          report.sourceId !== draft.id ||
          report.settings.id !== chosen.id ||
          report.taxYear !== draft.taxYear
        )
          throw Error('Unexpected configured report')
        return report
      },
      (r) => navigate(base + '/' + r.id),
    )
  }
  return (
    <>
      <p>
        {t('tx.sourceNet')} · {money(draft.totals.profitUah)} UAH
      </p>
      {data.items.length === 0 ? (
        <p>{t('tx.noSettings', { year: draft.taxYear })}</p>
      ) : (
        <>
          <label className="field">
            <span>{t('tx.choose', { year: draft.taxYear })}</span>
            <select
              disabled={write.busy}
              value={id}
              onChange={(e) => {
                setId(e.target.value)
                write.setError('')
              }}
            >
              <option value="">{t('tx.select')}</option>
              {data.items.map((s, i) => (
                <option value={s.id} key={s.id}>
                  {data.page === 1 && i === 0 ? t('tx.latest') + ' · ' : ''}
                  {new Date(s.createdAtUtc).toLocaleString(
                    i18n.resolvedLanguage,
                  )}{' '}
                  · {s.id}
                </option>
              ))}
            </select>
          </label>
          <Pager
            page={data.page}
            totalCount={data.totalCount}
            onPage={onPage}
          />
          {chosen && <RatesList settings={chosen} />}
          <Button disabled={!chosen || write.busy} onClick={save}>
            {t('tx.generate')}
          </Button>
        </>
      )}
      <p>
        <Link
          to={'/tax-settings/' + draft.taxYear}
          state={{
            year: draft.taxYear,
            portfolioId: draft.portfolioId,
            draftId: draft.id,
          }}
        >
          {t('tx.manageRates', { year: draft.taxYear })}
        </Link>
      </p>
      <p>
        <Link to={base + '?year=' + draft.taxYear}>{t('tx.history')}</Link>
      </p>
      {write.error && <p role="alert">{t(write.error)}</p>}
    </>
  )
}
export function ConfigureDraft({ draft }: { draft: Draft }) {
  const { t } = useTranslation()
  const heading = useRef<HTMLHeadingElement>(null)
  const [open, setOpen] = useState(false),
    [page, setPage] = useState(1)
  const path = settingsPath(draft.taxYear, page)
  return (
    <>
      <h2 tabIndex={-1} ref={heading}>
        {t('tx.title')}
      </h2>
      {open ? (
        <ApiRead
          key={path}
          path={path}
          parse={settingsPage}
          errorKey={taxError}
        >
          {(data) =>
            data.page !== page ||
            data.items.some((s) => s.taxYear !== draft.taxYear) ? (
              <p role="alert">{t('tx.unavailable')}</p>
            ) : (
              <ChooseRevision data={data} draft={draft} onPage={setPage} />
            )
          }
        </ApiRead>
      ) : (
        <Button
          onClick={() => {
            setOpen(true)
            heading.current?.focus()
          }}
        >
          {t('tx.prepare')}
        </Button>
      )}
    </>
  )
}
