import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import {
  configuredPage,
  configuredStatus,
  readConfigured,
  taxError,
  taxFields,
  type ConfiguredReport,
} from '../api/configured-tax'
import { isPortfolioId, pageSize, readPortfolio } from '../api/portfolios'
import { ApiRead } from '../components/api-read'
import { useAmounts } from '../components/amounts'
import { ExactAmounts } from '../components/exact-amounts'
import { AmountTable } from '../components/ledger-money'
import { ReportDownload } from '../components/report-download'
import { ReportYear } from '../components/report-year'
import { Button } from '../components/ui/button'
import { RatesList } from './tax-settings'
import { Pager } from './trading/controls'

function TaxHistory({
  base,
  portfolioId,
}: {
  base: string
  portfolioId: string
}) {
  const { t, i18n } = useTranslation(),
    [params, setParams] = useSearchParams()
  const now = new Date().getUTCFullYear(),
    year = Number(params.get('year') ?? now - 1),
    page = Number(params.get('page') ?? 1)
  const valid =
    Number.isInteger(year) &&
    year >= 2000 &&
    year <= now &&
    Number.isSafeInteger(page) &&
    page >= 1 &&
    page <= 2147483647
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
    <>
      <h1>{t('tx.title')}</h1>
      <section className="portfolio-panel ledger-filter">
        <ReportYear
          year={year}
          onChange={(y) => setParams({ year: String(y) })}
        />
        {valid && (
          <p>
            <Link
              to={'/portfolios/' + portfolioId + '/tax-reports?year=' + year}
            >
              {t('tx.pickDraft')}
            </Link>
          </p>
        )}
      </section>
      <section className="portfolio-panel">
        <h2>{t('tx.history')}</h2>
        {valid ? (
          <ApiRead
            key={path}
            path={path}
            parse={configuredPage}
            errorKey={taxError}
          >
            {(data) =>
              data.page !== page ||
              data.items.some((s) => s.taxYear !== year) ? (
                <p role="alert">{t('tx.unavailable')}</p>
              ) : (
                <>
                  {data.items.length === 0 && <p>{t('tx.empty')}</p>}
                  <ul className="trade-list">
                    {data.items.map((s) => (
                      <li key={s.id}>
                        <Link to={base + '/' + s.id}>
                          {t('tx.reportYear', { year })} ·{' '}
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
                    onPage={(n) =>
                      setParams({ year: String(year), page: String(n) })
                    }
                  />
                </>
              )
            }
          </ApiRead>
        ) : (
          <p role="alert">
            {t('rp.InvalidInput')} <Link to={base}>{t('rp.firstPage')}</Link>
          </p>
        )}
      </section>
    </>
  )
}
function TaxDetail({
  report: r,
  base,
}: {
  report: ConfiguredReport
  base: string
}) {
  const { t, i18n } = useTranslation(),
    [check, setCheck] = useState(0)
  const { money } = useAmounts()
  const path = '/api' + base + '/' + r.id
  return (
    <>
      <Link to={base + '?year=' + r.taxYear}>{t('tx.history')}</Link>
      <h1>{t('tx.reportYear', { year: r.taxYear })}</h1>
      <section className="portfolio-panel">
        <h2>{r.portfolioName}</h2>
        <p>{t('tx.scope')}</p>
        <AmountTable caption={t('tx.totals')} tax>
          <thead>
            <tr>
              <th scope="col">{t('hs.amount')}</th>
              <th scope="col">UAH</th>
            </tr>
          </thead>
          <tbody>
            {taxFields.map((f) => (
              <tr key={f}>
                <th scope="row">{t('tx.' + f)}</th>
                <td>
                  {f === 'totalTaxUah' ? (
                    <strong>{money(r.amounts[f])}</strong>
                  ) : (
                    money(r.amounts[f])
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </AmountTable>
        <ExactAmounts />
        <ReportDownload
          path={path}
          id={r.id}
          year={r.taxYear}
          kind="configured-tax"
        />
      </section>
      <section className="portfolio-panel">
        <h2>{t('tx.used')}</h2>
        <RatesList settings={r.settings} />
        <p>{t('tx.dividends')}</p>
        <p>
          {t('tx.revision')} · {r.settings.id}
        </p>
        <p>
          <Link
            to={'/portfolios/' + r.portfolioId + '/tax-reports/' + r.sourceId}
          >
            {t('tx.backDraft')}
          </Link>
        </p>
        <details>
          <summary>{t('rp.calculation')}</summary>
          <p>
            {t('pf.created')} ·{' '}
            {new Date(r.createdAtUtc).toLocaleString(i18n.resolvedLanguage)}
          </p>
          <p>
            {t('tx.reportId')} · {r.id}
          </p>
          <p>
            {r.calculation} · {r.rounding}
          </p>
          <p>SHA-256 · {r.sourceDigest}</p>
        </details>
      </section>
      <section className="portfolio-panel">
        <h2>{t('tx.compareTitle')}</h2>
        <Button variant="secondary" onClick={() => setCheck((n) => n + 1)}>
          {t('tx.compare')}
        </Button>
        {check > 0 && (
          <ApiRead
            key={check}
            path={path + '/current-status'}
            parse={configuredStatus}
            errorKey={taxError}
          >
            {(s) =>
              s.id !== r.id ? (
                <p role="alert">{t('tx.unavailable')}</p>
              ) : (
                <div role="status">
                  <p>{t(s.usesLatest ? 'tx.latestUsed' : 'tx.olderUsed')}</p>
                  <p>{t('tx.' + s.source)}</p>
                </div>
              )
            }
          </ApiRead>
        )}
      </section>
    </>
  )
}
export function ConfiguredReportsPage() {
  const { id = '', reportId } = useParams(),
    { t } = useTranslation()
  const base = '/portfolios/' + id + '/configured-tax-reports'
  return (
    <section className="page portfolio-page trade-workspace ledger-page">
      {!isPortfolioId(id) ||
      (reportId !== undefined && !isPortfolioId(reportId)) ? (
        <h1>{t('tx.unavailable')}</h1>
      ) : (
        <ApiRead key={id} path={'/api/portfolios/' + id} parse={readPortfolio}>
          {(p) =>
            p.id !== id ? (
              <p role="alert">{t('tx.unavailable')}</p>
            ) : (
              <>
                <Link className="portfolio-back" to={'/portfolios/' + id}>
                  {p.name}
                </Link>
                {p.isArchived && <p>{t('pf.archived')}</p>}
                {reportId ? (
                  <ApiRead
                    key={reportId}
                    path={'/api' + base + '/' + reportId}
                    parse={readConfigured}
                    errorKey={taxError}
                  >
                    {(r) =>
                      r.id === reportId && r.portfolioId === id ? (
                        <TaxDetail base={base} report={r} />
                      ) : (
                        <p role="alert">{t('tx.unavailable')}</p>
                      )
                    }
                  </ApiRead>
                ) : (
                  <TaxHistory base={base} portfolioId={id} />
                )}
              </>
            )
          }
        </ApiRead>
      )}
    </section>
  )
}
