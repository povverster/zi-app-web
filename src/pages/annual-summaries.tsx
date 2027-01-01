import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams, useParams } from 'react-router'
import {
  annualPath,
  annualError,
  readSummary,
  readAnnualStatus,
  summaryPage,
  type Summary,
} from '../api/annual-summary'
import { isPortfolioId, pageSize } from '../api/portfolios'
import { ApiRead } from '../components/api-read'
import { useAmounts } from '../components/amounts'
import { ExactAmounts } from '../components/exact-amounts'
import { Totals } from '../components/ledger-money'
import { ReportDownload } from '../components/report-download'
import { Button } from '../components/ui/button'
import { Pager } from './trading/controls'
import { AnnualCreate } from './annual-create'

function History() {
  const { t, i18n } = useTranslation(),
    [params, setParams] = useSearchParams()
  const page = Number(params.get('page') ?? 1)
  const path = annualPath + '?page=' + page + '&pageSize=' + pageSize
  return (
    <>
      <h1>{t('tx.annual')}</h1>
      <p className="intro-copy">{t('an.scope')}</p>
      <div className="portfolio-actions">
        <Button asChild>
          <Link to="/annual-summaries/new">{t('an.create')}</Link>
        </Button>
      </div>
      <section className="portfolio-panel annual-section">
        <h2>{t('an.history')}</h2>
        {!Number.isSafeInteger(page) ||
        page < 1 ||
        (page - 1) * pageSize > 2147483647 ? (
          <p role="alert">
            {t('an.InvalidInput')}{' '}
            <Link to="/annual-summaries">{t('rp.firstPage')}</Link>
          </p>
        ) : (
          <ApiRead
            key={path}
            path={path}
            parse={summaryPage}
            errorKey={annualError}
          >
            {(data) =>
              data.page !== page ? (
                <p role="alert">{t('an.missing')}</p>
              ) : (
                <>
                  {data.items.length === 0 && <p>{t('an.noSummaries')}</p>}
                  <ul className="ledger-records">
                    {data.items.map((s) => (
                      <li key={s.id}>
                        <Link to={'/annual-summaries/' + s.id}>
                          {t('an.draft', { year: s.taxYear })} ·{' '}
                          {new Date(s.createdAtUtc).toLocaleString(
                            i18n.resolvedLanguage,
                          )}
                        </Link>
                        <small>{s.id}</small>
                      </li>
                    ))}
                  </ul>
                  <Pager
                    page={page}
                    totalCount={data.totalCount}
                    onPage={(n) => setParams({ page: String(n) })}
                  />
                </>
              )
            }
          </ApiRead>
        )}
      </section>
    </>
  )
}
function Comparison({ summary }: { summary: Summary }) {
  const { t } = useTranslation(),
    [check, setCheck] = useState(0)
  const path = annualPath + '/' + summary.id + '/current-status'
  return (
    <section className="portfolio-panel annual-section">
      <h2>{t('rp.comparison')}</h2>
      <Button variant="secondary" onClick={() => setCheck((n) => n + 1)}>
        {t('rp.check')}
      </Button>
      {check > 0 && (
        <ApiRead
          key={check}
          path={path}
          parse={readAnnualStatus}
          errorKey={annualError}
        >
          {(s) =>
            s.id !== summary.id ? (
              <p role="alert">{t('an.missing')}</p>
            ) : (
              <>
                <p role="status">{t('an.status' + s.status)}</p>
                {s.inventoryChanged && (
                  <>
                    <p>{t('an.inventoryChanged')}</p>
                    <ul>
                      {s.inventory.map((p) => (
                        <li key={p.id}>
                          {p.name}
                          {p.isArchived ? ' · ' + t('pf.archived') : ''}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <ul className="ledger-records">
                  {s.sources.map((x) => (
                    <li key={x.reportId}>
                      <strong>
                        {summary.inventory.find((p) => p.id === x.portfolioId)
                          ?.name ?? x.portfolioId}
                      </strong>{' '}
                      · {t('an.source' + x.status)}
                      {!x.currentVersion &&
                        [
                          'Current',
                          'InputsChanged',
                          'CurrentInputsInvalid',
                        ].includes(x.status) && <p>{t('rp.oldVersion')}</p>}
                    </li>
                  ))}
                </ul>
              </>
            )
          }
        </ApiRead>
      )}
    </section>
  )
}
function Detail({ s }: { s: Summary }) {
  const { t, i18n } = useTranslation()
  const { money } = useAmounts()
  return (
    <>
      <Link className="portfolio-back" to="/annual-summaries">
        {t('an.history')}
      </Link>
      <h1>{t('an.draft', { year: s.taxYear })}</h1>
      <p className="intro-copy">
        {new Date(s.createdAtUtc).toLocaleString(i18n.resolvedLanguage)} ·{' '}
        {s.id}
      </p>
      <section className="portfolio-panel annual-section">
        <h2>{t('an.results')}</h2>
        <p>{t('an.scope')}</p>
        <Totals caption="an.subtotal" value={s.subtotal} />
        <ExactAmounts />
        {s.sources.length === 0 && <p>{t('an.emptySelection')}</p>}
        <p>
          {t('an.externalSubtotal')} ·{' '}
          <strong>
            {s.externalSubtotal === null
              ? t('an.Unknown')
              : money(s.externalSubtotal) + ' UAH'}
          </strong>
        </p>
        <ReportDownload
          path={annualPath + '/' + s.id}
          id={s.id}
          year={s.taxYear}
          kind="annual-preparation"
        />
      </section>
      <section className="portfolio-panel annual-section">
        <h2>{t('an.sources')}</h2>
        <h3>
          {t('an.included')} ({s.sources.length})
        </h3>
        <ul className="ledger-records">
          {s.sources.map((x) => (
            <li key={x.draft.id}>
              <strong>{x.draft.name}</strong>
              {s.inventory.find((p) => p.id === x.draft.portfolioId)
                ?.isArchived && ' · ' + t('pf.archived')}
              <p>
                {money(x.draft.totals.profitUsd)} USD ·{' '}
                {money(x.draft.totals.profitUah)} UAH
              </p>
              <p>
                {t('an.alias')} · {x.alias ?? t('an.Unknown')}
              </p>
              <Link
                to={
                  '/portfolios/' +
                  x.draft.portfolioId +
                  '/tax-reports/' +
                  x.draft.id
                }
              >
                {t('tx.backDraft')} · {x.draft.id}
              </Link>
              <details>
                <summary>{t('rp.calculation')}</summary>
                <p>
                  {x.draft.calculationVersion} · {x.draft.yearPolicy} ·{' '}
                  {x.draft.roundingPolicy}
                </p>
                <small>SHA-256 · {x.hash}</small>
              </details>
            </li>
          ))}
        </ul>
        <h3>
          {t('an.omitted')} ({s.omitted.length})
        </h3>
        <ul>
          {s.omitted.map((id) => {
            const p = s.inventory.find((x) => x.id === id)
            return (
              <li key={id}>
                {p?.name ?? id}
                {p?.isArchived ? ' · ' + t('pf.archived') : ''}
              </li>
            )
          })}
        </ul>
      </section>
      <section className="portfolio-panel annual-section">
        <h2>{t('an.external')}</h2>
        <p>
          {t('an.externalCoverage')} · {t('an.' + s.outside)}
        </p>
        <ul className="ledger-records">
          {s.investments.map((x) => (
            <li key={x.reference}>
              <strong>{x.description}</strong> · {money(x.profitUah)} UAH
              <p>
                {t('an.reference')} · {x.reference}
              </p>
              <p>
                {t('an.coverage')} · {x.coverage}
              </p>
              <p>
                {t('an.evidenceReference')} · {x.evidenceReference}
              </p>
            </li>
          ))}
        </ul>
        <h2>{t('an.claims')}</h2>
        <p>
          {t('an.priorCoverage')} · {t('an.' + s.prior)}
        </p>
        <p>{t('an.claimHelp')}</p>
        <ul className="ledger-records">
          {s.claims.map((x, i) => (
            <li key={i}>
              <strong>{x.originYear}</strong>
              <p>
                {t('an.amountUah')} · {money(x.amountUah)}
              </p>
              <p>
                {t('an.previouslyUsedUah')} · {money(x.previouslyUsedUah)}
              </p>
              <p>
                {t('an.evidenceReference')} · {x.evidenceReference}
              </p>
            </li>
          ))}
        </ul>
      </section>
      <section className="portfolio-panel annual-section">
        <h2>{t('an.reviewIssues')}</h2>
        <ul>
          {s.issues.map((issue) => (
            <li key={issue}>{t('an.' + issue, { defaultValue: issue })}</li>
          ))}
        </ul>
      </section>
      <Comparison summary={s} />
    </>
  )
}
export default function AnnualSummaries() {
  const { summaryId } = useParams(),
    { t } = useTranslation()
  return (
    <section className="page portfolio-page trade-workspace ledger-page annual-workspace">
      {!summaryId ? (
        <History />
      ) : summaryId === 'new' ? (
        <AnnualCreate />
      ) : isPortfolioId(summaryId) ? (
        <ApiRead
          key={summaryId}
          path={annualPath + '/' + summaryId}
          parse={readSummary}
          errorKey={annualError}
        >
          {(s) =>
            s.id === summaryId ? (
              <Detail s={s} />
            ) : (
              <p role="alert">{t('an.missing')}</p>
            )
          }
        </ApiRead>
      ) : (
        <h1>{t('an.missing')}</h1>
      )}
    </section>
  )
}
