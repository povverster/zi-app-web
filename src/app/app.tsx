import {
  type ReactNode,
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import {
  Activity,
  ChartNoAxesCombined,
  CloudDownload,
  FileText,
  LayoutDashboard,
  Menu,
  X,
  Wallet,
  UserRound,
  Users,
} from 'lucide-react'
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router'
import { useTranslation } from 'react-i18next'
import { AppVersion } from '../components/app-version'
import { LanguagePicker } from '../components/language-picker'
import { AmountsProvider } from '../components/exact-amounts'
import { CashPage } from '../pages/cash'
import { HoldingsPage } from '../pages/holdings'

import { AssetEditPage } from '../pages/asset-edit'
import { AssetImportPage } from '../pages/asset-import'
import { SplitsPage, SplitCatalogPage } from '../pages/splits'
import { TradesPage } from '../pages/trading/workspace'
import { OverviewPage } from '../pages/overview'
import { ConnectionPage } from '../pages/connection'
import { NotFoundPage } from '../pages/not-found'
import { LoginPage } from '../pages/login'
import {
  AccountCreatePage,
  AccountDetailPage,
  AccountsPage,
} from '../pages/accounts'
import { MyAccountPage } from '../pages/my-account'
import {
  PortfoliosPage,
  PortfolioDetailPage,
  PortfolioCreatePage,
} from '../pages/portfolios'
import { RequireSession } from '../auth/access'
import { useAuth } from '../auth/context'
import { showLook } from '../theme/theme'
import { authErrorKey } from '../auth/errors'
import { Button } from '../components/ui/button'
const TaxReportPage = lazy(() =>
  import('../pages/tax-report').then((m) => ({ default: m.TaxReportPage })),
)
const PortfolioTaxReportPage = lazy(() =>
  import('../pages/tax-report').then((m) => ({
    default: m.PortfolioTaxReportPage,
  })),
)
const TaxSettingsPage = lazy(() =>
  import('../pages/tax-settings').then((m) => ({ default: m.TaxSettingsPage })),
)
const CashImportPage = lazy(() =>
  import('../pages/cash-import').then((m) => ({ default: m.CashImportPage })),
)
const BalancesPage = lazy(() =>
  import('../pages/balances').then((m) => ({ default: m.BalancesPage })),
)
const PriceAnswersPage = lazy(() =>
  import('../pages/price-answers').then((m) => ({
    default: m.PriceAnswersPage,
  })),
)
const DividendsPage = lazy(() =>
  import('../pages/dividends').then((m) => ({ default: m.DividendsPage })),
)
// Temporary, see pages/balance-import.tsx.
const BalanceImportPage = lazy(() =>
  import('../pages/balance-import').then((m) => ({
    default: m.BalanceImportPage,
  })),
)

// The keyboard and screen readers continue in the content. Without preventScroll the browser would hide the header.
const focusContent = () =>
  document.getElementById('main-content')?.focus({ preventScroll: true })

function Brand() {
  const { t } = useTranslation()
  return (
    <NavLink to="/" className="brand">
      <svg className="brand-mark" viewBox="0 -11 122 122" aria-hidden="true">
        <use href="/favicon.svg#brand" />
      </svg>
      <span>
        <strong>
          ZiApp<span className="brand-dot">.</span>
        </strong>
        <small>{t('brand.subtitle')}</small>
      </span>
    </NavLink>
  )
}

function WorkspaceMenu({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  return (
    <div
      className="workspace-menu"
      onKeyDown={(event) => {
        if (
          open &&
          event.key === 'Escape' &&
          toggle.current?.getClientRects().length
        ) {
          setOpen(false)
          toggle.current.focus()
        }
      }}
    >
      <button
        type="button"
        ref={toggle}
        className="menu-toggle"
        aria-expanded={open}
        aria-controls="workspace-links"
        onClick={() => setOpen(!open)}
      >
        {open ? (
          <X size={18} aria-hidden="true" />
        ) : (
          <Menu size={18} aria-hidden="true" />
        )}
        {t('nav.menu')}
      </button>
      <nav
        id="workspace-links"
        aria-label={t('nav.label')}
        onClick={(event) => {
          if (
            open &&
            event.target instanceof Element &&
            event.target.closest('a') &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.shiftKey
          ) {
            setOpen(false)
            focusContent()
          }
        }}
      >
        {children}
      </nav>
    </div>
  )
}

function Layout() {
  const { t } = useTranslation()
  const { status, account, busy, store } = useAuth()
  const [logoutError, setLogoutError] = useState('')
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const isUser = account?.role === 'User'
  // Without an account there is nothing to open, so the page has no menu and the logo is at the top.
  const signedOut =
    !account && (status === 'anonymous' || pathname === '/login')
  const previousPath = useRef(pathname)
  const pageKey =
    pathname === '/'
      ? 'nav.overview'
      : pathname === '/connection'
        ? 'nav.system'
        : pathname === '/login'
          ? 'auth.signIn'
          : pathname === '/admin/accounts'
            ? 'accounts.nav'
            : pathname === '/admin/prices'
              ? 'pa.title'
              : pathname === '/account'
                ? 'acct.title'
                : pathname === '/admin/accounts/new'
                  ? 'accounts.create'
                  : /^\/admin\/accounts\/[^/]+\/?$/.test(pathname)
                    ? 'acct.manage'
                    : /^\/portfolios(?:\/[^/]+)?\/?$/.test(pathname)
                      ? 'nav.portfolios'
                      : /^\/portfolios\/[^/]+\/trades(?:\/|$)/.test(pathname)
                        ? /\/import\/?$/.test(pathname)
                          ? 'ti.title'
                          : 'nav.trades'
                        : /^\/portfolios\/[^/]+\/cash\/?$/.test(pathname)
                          ? 'perf.statement'
                          : /^\/portfolios\/[^/]+\/balances(?:\/import)?\/?$/.test(
                                pathname,
                              )
                            ? 'bl.title'
                            : /^\/portfolios\/[^/]+\/cash\/import\/?$/.test(
                                  pathname,
                                )
                              ? 'ci.title'
                              : /^\/portfolios\/[^/]+\/dividends\/?$/.test(
                                    pathname,
                                  )
                                ? 'dv.title'
                                : /^\/portfolios\/[^/]+\/holdings\/?$/.test(
                                      pathname,
                                    )
                                  ? 'hs.holdings'
                                  : /^\/instruments(?:\/|$)/.test(pathname)
                                    ? /^\/instruments\/import\/?$/.test(
                                        pathname,
                                      )
                                      ? 'ai.title'
                                      : /^\/instruments\/[^/]+\/edit\/?$/.test(
                                            pathname,
                                          )
                                        ? 'tr.editAsset'
                                        : 'hs.splits'
                                    : /^\/portfolios\/[^/]+\/tax-report\/?$/.test(
                                          pathname,
                                        )
                                      ? 'rp.title'
                                      : /^\/tax-report\/?$/.test(pathname)
                                        ? 'rp.all'
                                        : /^\/tax-settings(?:\/|$)/.test(
                                              pathname,
                                            )
                                          ? 'rp.settings'
                                          : 'notFound.title'
  // Without an account the page keeps the colors it has, also after sign-out.
  useLayoutEffect(() => {
    if (account) showLook(account.personalization)
  }, [account])
  useEffect(() => {
    document.title = t(pageKey) + ' · ZiApp'
  }, [t, pageKey])
  useEffect(() => {
    if (previousPath.current !== pathname) {
      document.documentElement.scrollTop = 0
      focusContent()
    }
    previousPath.current = pathname
  }, [pathname])
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        {t('common.skip')}
      </a>
      {!signedOut && (
        <aside className="sidebar">
          <Brand />
          {account && (
            <WorkspaceMenu key={pathname}>
              <p className="nav-caption">{t('nav.workspace')}</p>
              <NavLink to="/" end className="nav-item">
                <LayoutDashboard size={19} aria-hidden="true" />
                {t('nav.overview')}
              </NavLink>
              {isUser && (
                <NavLink to="/portfolios" className="nav-item">
                  <Wallet size={19} aria-hidden="true" />
                  {t('nav.portfolios')}
                </NavLink>
              )}
              <NavLink to="/instruments" className="nav-item">
                <ChartNoAxesCombined size={19} aria-hidden="true" />
                {t('hs.splits')}
              </NavLink>
              {isUser && (
                // The full name takes two lines. A portfolio has its own tax report.
                <NavLink
                  to="/tax-report"
                  className="nav-item"
                  title={t('rp.all')}
                  aria-label={t('rp.all')}
                >
                  <FileText size={19} aria-hidden="true" />
                  {t('rp.title')}
                </NavLink>
              )}
              {isUser && (
                <NavLink to="/tax-settings" className="nav-item">
                  <FileText size={19} aria-hidden="true" />
                  {t('rp.settings')}
                </NavLink>
              )}
              <NavLink to="/account" className="nav-item">
                <UserRound size={19} aria-hidden="true" />
                {t('acct.title')}
              </NavLink>
              {account.role === 'SuperAdmin' && (
                <>
                  <NavLink to="/connection" className="nav-item">
                    <Activity size={19} aria-hidden="true" />
                    {t('nav.system')}
                  </NavLink>
                  <NavLink to="/admin/accounts" className="nav-item">
                    <Users size={19} aria-hidden="true" />
                    {t('accounts.nav')}
                  </NavLink>
                  <NavLink to="/admin/prices" className="nav-item">
                    <CloudDownload size={19} aria-hidden="true" />
                    {t('pa.title')}
                  </NavLink>
                </>
              )}
              <AppVersion />
            </WorkspaceMenu>
          )}
        </aside>
      )}
      <div className="workspace">
        <header className="topbar">
          {signedOut ? (
            <Brand />
          ) : (
            <span className="breadcrumb">
              {t('brand.subtitle')} <span>/</span> <strong>{t(pageKey)}</strong>
            </span>
          )}
          <div className="header-actions">
            <LanguagePicker />
            {account ? (
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => {
                  setLogoutError('')
                  void store
                    .logout()
                    .then((signedOut) => {
                      if (signedOut)
                        navigate('/login', { replace: true, state: null })
                    })
                    .catch((error: unknown) =>
                      setLogoutError(authErrorKey(error)),
                    )
                }}
              >
                {t(busy ? 'auth.signingOut' : 'auth.signOut')}
              </Button>
            ) : (
              pathname !== '/login' && (
                <NavLink to="/login" className="sign-in-link">
                  {t('auth.signIn')}
                </NavLink>
              )
            )}
          </div>
        </header>
        {account && (
          <div className="session-strip">
            <span>
              {t('auth.signedIn')}{' '}
              <Link to="/account" title={t('acct.title')}>
                {account.displayName}
              </Link>
            </span>
            <span>
              {t('auth.yourRole')}{' '}
              <strong>{t(isUser ? 'accounts.user' : 'accounts.admin')}</strong>
            </span>
          </div>
        )}
        {logoutError && account && (
          <p className="form-error logout-error" role="alert">
            {t(logoutError)}
          </p>
        )}
        <main id="main-content" tabIndex={-1}>
          <Suspense fallback={<p role="status">{t('tr.loading')}</p>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
export function App() {
  return (
    <AmountsProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="login" element={<LoginPage />} />
          <Route element={<RequireSession />}>
            <Route index element={<OverviewPage />} />
            <Route path="account" element={<MyAccountPage />} />
            <Route path="instruments" element={<SplitCatalogPage />} />
            <Route
              path="instruments/:instrumentId/splits/*"
              element={<SplitsPage />}
            />
          </Route>
          <Route element={<RequireSession role="User" />}>
            <Route path="portfolios" element={<PortfoliosPage />} />
            <Route path="portfolios/new" element={<PortfolioCreatePage />} />
            <Route path="portfolios/:id" element={<PortfolioDetailPage />} />
            <Route path="portfolios/:id/trades/*" element={<TradesPage />} />
            <Route path="portfolios/:id/cash" element={<CashPage />} />
            {/* The chart is on the portfolio page now. */}
            <Route
              path="portfolios/:id/performance"
              element={<Navigate to=".." relative="path" replace />}
            />
            <Route
              path="portfolios/:id/cash/import"
              element={<CashImportPage />}
            />
            <Route path="portfolios/:id/balances" element={<BalancesPage />} />
            <Route
              path="portfolios/:id/dividends"
              element={<DividendsPage />}
            />
            <Route
              path="portfolios/:id/balances/import"
              element={<BalanceImportPage />}
            />
            <Route path="portfolios/:id/holdings" element={<HoldingsPage />} />
            <Route
              path="portfolios/:id/tax-report"
              element={<PortfolioTaxReportPage />}
            />
            <Route path="tax-report" element={<TaxReportPage />} />
            <Route path="tax-settings/:year?" element={<TaxSettingsPage />} />
          </Route>
          <Route element={<RequireSession role="SuperAdmin" />}>
            <Route path="instruments/import" element={<AssetImportPage />} />
            <Route
              path="instruments/:instrumentId/edit"
              element={<AssetEditPage />}
            />
            <Route path="admin/accounts" element={<AccountsPage />} />
            <Route path="admin/accounts/new" element={<AccountCreatePage />} />
            <Route path="admin/accounts/:id" element={<AccountDetailPage />} />
            <Route path="admin/prices" element={<PriceAnswersPage />} />
          </Route>
          <Route path="connection" element={<ConnectionPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AmountsProvider>
  )
}
