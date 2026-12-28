import {
  ArrowRight,
  Check,
  FileText,
  FolderOpen,
  Layers,
  Wallet,
  ArrowLeftRight,
  ChartNoAxesCombined,
  UserPlus,
} from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/context'
import { Button } from '../components/ui/button'
function AdminOverview() {
  const { t } = useTranslation()
  return (
    <div className="page">
      <div className="page-intro">
        <p className="eyebrow">{t('accounts.eyebrow')}</p>
        <h1>{t('admin.title')}</h1>
        <p className="intro-copy">{t('admin.subtitle')}</p>
      </div>
      <div className="feature-grid">
        {(
          [
            [UserPlus, 'accounts', '/admin/accounts', 'accounts.nav'],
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

function UserOverview() {
  const { t } = useTranslation()
  return (
    <div className="page">
      <div className="page-intro">
        <p className="eyebrow">{t('home.eyebrow')}</p>
        <h1>{t('home.title')}</h1>
        <p className="intro-copy">{t('home.subtitle')}</p>
      </div>
      <section className="welcome-card" aria-labelledby="welcome-title">
        <div className="welcome-copy">
          <span className="pill">
            <Check size={14} aria-hidden="true" />
            {t('home.badge')}
          </span>
          <h2 id="welcome-title">{t('home.sessionTitle')}</h2>
          <p>{t('pf.intro')}</p>
          <Button asChild>
            <Link to="/portfolios">
              {t('pf.open')}
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </Button>
        </div>
        <div className="empty-preview">
          <div className="portfolio-art" aria-hidden="true">
            <div className="art-card back">
              <Layers size={21} />
            </div>
            <div className="art-card front">
              <FolderOpen size={31} />
              <span />
              <span />
            </div>
          </div>
          <strong>{t('nav.portfolios')}</strong>
        </div>
      </section>
      <section className="feature-section" aria-labelledby="features-title">
        <h2 className="eyebrow" id="features-title">
          {t('home.details')}
        </h2>
        <div className="feature-grid">
          {(
            [
              [Wallet, 'portfolios'],
              [ArrowLeftRight, 'trades'],
              [FileText, 'reports'],
            ] as const
          ).map(([Icon, key], index) => (
            <article className="feature-card" key={key}>
              <div className="feature-heading">
                <Icon size={22} aria-hidden="true" />
                <span>0{index + 1}</span>
              </div>
              <h3>{t('home.' + key + 'Title')}</h3>
              <p>{t('home.' + key + 'Body')}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="roadmap" aria-labelledby="roadmap-title">
        <div className="section-heading">
          <div>
            <h2 id="roadmap-title">{t('home.roadmap')}</h2>
            <p>{t('home.roadmapNote')}</p>
          </div>
          <span className="stage-count">
            09 <span>/ 09</span>
          </span>
        </div>
        <ol className="steps">
          {[
            ['home.step1', 'home.step1Body'],
            ['home.step2', 'home.step2Body'],
            ['home.step3', 'home.step3Body'],
            ['home.step4', 'home.step4Body'],
            ['tr.holdings', 'tr.holdingsBody'],
            ['rp.title', 'hs.nextReport'],
            ['rp.next', 'home.reportsBody'],
            ['tx.annual', 'tx.annualHelp'],
            ['an.statistics', 'an.statsHelp'],
          ].map(([title, description]) => {
            return (
              <li key={title}>
                <span className="step-number completed" aria-hidden="true">
                  <Check size={16} />
                </span>
                <div>
                  <h3>{t(title!)}</h3>
                  <p>{t(description!)}</p>
                </div>
                <span className="step-label ready">{t('home.ready')}</span>
              </li>
            )
          })}
        </ol>
      </section>
    </div>
  )
}
