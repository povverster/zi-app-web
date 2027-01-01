import { useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import type { Portfolio } from '../api/portfolios'
import { pageSize } from '../api/portfolios'
import { reportPage } from '../api/reports'
import { annualError, type Selection } from '../api/annual-summary'
import { ApiRead } from '../components/api-read'
import { Button } from '../components/ui/button'
import { Field, Pager } from './trading/controls'

function DraftPicker({
  year,
  portfolio,
  selected,
  onSelect,
}: {
  year: number
  portfolio: Portfolio
  selected?: Selection
  onSelect: (reportId: string) => void
}) {
  const { t, i18n } = useTranslation(),
    [page, setPage] = useState(1),
    [revision, setRevision] = useState(0)
  const base = '/portfolios/' + portfolio.id + '/tax-reports'
  const path =
    '/api' +
    base +
    '?taxYear=' +
    year +
    '&page=' +
    page +
    '&pageSize=' +
    pageSize
  return (
    <div className="annual-picker">
      <ApiRead
        key={path + ':' + revision}
        path={path}
        parse={reportPage}
        errorKey={annualError}
      >
        {(data) => {
          if (
            data.page !== page ||
            data.items.some(
              (r) => r.portfolioId !== portfolio.id || r.taxYear !== year,
            )
          )
            return <p role="alert">{t('an.missing')}</p>
          return (
            <>
              {data.items.length === 0 && <p>{t('an.noDrafts', { year })}</p>}
              {data.items.map((r) => (
                <label className="annual-choice" key={r.id}>
                  <input
                    type="radio"
                    name="annual-source"
                    checked={selected?.reportId === r.id}
                    disabled={r.status !== 'Draft'}
                    onChange={() => onSelect(r.id)}
                  />
                  <span>
                    {new Date(r.createdAtUtc).toLocaleString(
                      i18n.resolvedLanguage,
                    )}{' '}
                    · {r.id}
                    {r.status !== 'Draft' &&
                      ' · ' + t('rp.LegacySnapshotUnavailable')}
                  </span>
                </label>
              ))}
              <Pager
                page={page}
                totalCount={data.totalCount}
                onPage={setPage}
              />
            </>
          )
        }}
      </ApiRead>
      <div className="portfolio-actions">
        <Link to={base + '?year=' + year} target="_blank" rel="noreferrer">
          {t('an.openDrafts')}
        </Link>
        <Button
          variant="secondary"
          onClick={() => {
            setPage(1)
            setRevision((n) => n + 1)
          }}
        >
          {t('an.refreshDrafts')}
        </Button>
      </div>
    </div>
  )
}

export function AnnualSources({
  year,
  inventory,
  selections,
  onChange,
}: {
  year: number
  inventory: Portfolio[]
  selections: Selection[]
  onChange: (v: Selection[]) => void
}) {
  const { t } = useTranslation(),
    [pid, setPid] = useState('')
  const portfolio = inventory.find((p) => p.id === pid)
  const selected = selections.find((p) => p.portfolioId === pid)
  const omitted = inventory.filter(
    (p) => !selections.some((s) => s.portfolioId === p.id),
  )
  function update(reportId: string, alias: string | null) {
    onChange([
      ...selections.filter((p) => p.portfolioId !== pid),
      { portfolioId: pid, reportId, brokerAccountReference: alias },
    ])
  }
  return (
    <section className="portfolio-panel annual-section">
      <h2>{t('an.sources')}</h2>
      <p>{t('an.chooseHelp', { year })}</p>
      <label className="field">
        <span>{t('an.choosePortfolio')}</span>
        <select value={pid} onChange={(e) => setPid(e.target.value)}>
          <option value="">{t('an.choosePortfolio')}</option>
          {inventory.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {p.isArchived ? ' · ' + t('pf.archived') : ''}
            </option>
          ))}
        </select>
      </label>
      {portfolio &&
        (selected || selections.length < 20 ? (
          <DraftPicker
            key={pid}
            year={year}
            portfolio={portfolio}
            selected={selected}
            onSelect={(id) =>
              update(id, selected?.brokerAccountReference ?? null)
            }
          />
        ) : (
          <p>{t('an.atLimit')}</p>
        ))}
      {selected && (
        <Field
          label="an.alias"
          maxLength={200}
          value={selected.brokerAccountReference ?? ''}
          onChange={(e) => update(selected.reportId, e.target.value || null)}
        />
      )}
      <h3>
        {t('an.included')} ({selections.length})
      </h3>
      {selections.length === 0 && <p>{t('an.emptySelection')}</p>}
      <ul className="ledger-records">
        {selections.map((s) => (
          <li key={s.portfolioId}>
            <strong>
              {inventory.find((p) => p.id === s.portfolioId)?.name}
            </strong>{' '}
            ·{' '}
            <Link
              to={'/portfolios/' + s.portfolioId + '/tax-reports/' + s.reportId}
              target="_blank"
              rel="noreferrer"
            >
              {s.reportId}
            </Link>
            {s.brokerAccountReference && <p>{s.brokerAccountReference}</p>}
            <Button
              variant="secondary"
              onClick={() =>
                onChange(
                  selections.filter((i) => i.portfolioId !== s.portfolioId),
                )
              }
            >
              {t('an.remove')}
            </Button>
          </li>
        ))}
      </ul>
      <details>
        <summary>
          {t('an.omitted')} ({omitted.length})
        </summary>
        <ul>
          {omitted.map((p) => (
            <li key={p.id}>
              {p.name}
              {p.isArchived ? ' · ' + t('pf.archived') : ''}
            </li>
          ))}
        </ul>
      </details>
    </section>
  )
}
