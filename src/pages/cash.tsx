import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { isPortfolioId, readPortfolio } from '../api/portfolios'
import { ApiRead } from '../components/api-read'
import { BackLink } from '../components/back-link'
import { CashEditor } from './performance-cash'
import './performance.css'

/** Deposits, withdrawals, dividends and fees of a portfolio, entered by hand or imported. */
export function CashPage() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  const [saved, setSaved] = useState(0)
  return (
    <section className="page portfolio-page performance">
      {isPortfolioId(id) ? (
        <ApiRead key={id} path={'/api/portfolios/' + id} parse={readPortfolio}>
          {(portfolio) => (
            <>
              <BackLink to={'/portfolios/' + id}>{portfolio.name}</BackLink>
              <h1>{t('perf.statement')}</h1>
              {portfolio.isArchived && <p>{t('pf.archived')}</p>}
              {saved > 0 && (
                <p role="status" key={saved}>
                  {t('perf.saved')}
                </p>
              )}
              <CashEditor
                key={'editor' + saved}
                path={'/api/portfolios/' + id + '/performance/cash'}
                archived={portfolio.isArchived}
                onSave={() => setSaved(saved + 1)}
              />
            </>
          )}
        </ApiRead>
      ) : (
        <h1>{t('pf.missing')}</h1>
      )}
    </section>
  )
}
