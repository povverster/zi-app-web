import { useState } from 'react'
import { ArrowRight, ChartNoAxesCombined, Users } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/context'
import { Button } from '../components/ui/button'
import { PortfolioValueView } from './portfolio-value'
import { PriceProblems } from './price-problems'

function AdminOverview() {
  const { t } = useTranslation()
  return (
    <div className="page">
      <div className="page-intro">
        <p className="eyebrow">{t('accounts.eyebrow')}</p>
        <h1>{t('admin.title')}</h1>
        <p className="intro-copy">{t('admin.subtitle')}</p>
      </div>
      <PriceProblems />
      <div className="feature-grid">
        {(
          [
            [Users, 'accounts', '/admin/accounts', 'acct.openAll'],
            [ChartNoAxesCombined, 'catalog', '/instruments', 'hs.splits'],
          ] as const
        ).map(([Icon, key, path, action]) => (
          <section className="feature-card" key={key}>
            <div className="feature-heading">
              <Icon size={22} aria-hidden="true" />
            </div>
            <h2>{t('admin.' + key + 'Title')}</h2>
            <p>{t('admin.' + key + 'Body')}</p>
            <Button asChild>
              <Link to={path}>
                {t(action)}
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </Button>
          </section>
        ))}
      </div>
    </div>
  )
}

export function OverviewPage() {
  const { account } = useAuth()
  return account?.role === 'SuperAdmin' ? <AdminOverview /> : <UserOverview />
}

function Start() {
  const { t } = useTranslation()
  return (
    <section className="portfolio-panel" aria-labelledby="start">
      <h2 id="start">{t('vl.start')}</h2>
      <p>{t('vl.startHelp')}</p>
      <Button asChild>
        <Link to="/portfolios">
          {t('pf.open')}
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </Button>
    </section>
  )
}

function UserOverview() {
  const { t } = useTranslation()
  const [tab, setTab] = useState('')
  return (
    <section className="page portfolio-page performance">
      <h1>{t('nav.overview')}</h1>
      <PortfolioValueView tab={tab} onTab={setTab} empty={<Start />} />
    </section>
  )
}
