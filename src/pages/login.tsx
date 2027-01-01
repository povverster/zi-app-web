import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { LockKeyhole } from 'lucide-react'
import { useAuth } from '../auth/context'
import { SessionStatus } from '../auth/access'
import { authErrorKey } from '../auth/errors'
import { fromApiLanguage } from '../i18n/languages'
import { Button } from '../components/ui/button'
import { isPortfolioId } from '../api/portfolios'

function safePortfolioPath(path: string) {
  const parts = path.split('/')
  if (!isPortfolioId(parts[2] ?? '')) return false
  if (parts.length === 3) return true
  if (['holdings', 'performance', 'dividends'].includes(parts[3]!))
    return parts.length === 4
  if (parts[3] === 'balances')
    return parts.length === 4 || (parts.length === 5 && parts[4] === 'import')
  if (parts[3] === 'cash') return parts.length === 5 && parts[4] === 'import'
  if (parts[3] === 'tax-reports' || parts[3] === 'configured-tax-reports')
    return (
      parts.length === 4 || (parts.length === 5 && isPortfolioId(parts[4]!))
    )
  if (parts[3] !== 'trades') return false
  if (parts.length === 4) return true
  if (parts.length === 5)
    return (
      ['new', 'import', 'audit'].includes(parts[4]!) || isPortfolioId(parts[4]!)
    )
  return (
    parts.length === 6 && isPortfolioId(parts[4]!) && parts[5] === 'correct'
  )
}

function safeInstrumentPath(path: string) {
  const parts = path.split('/')
  if (
    parts[0] !== '' ||
    parts[1] !== 'instruments' ||
    !isPortfolioId(parts[2] ?? '') ||
    parts[3] !== 'splits'
  )
    return false
  return (
    parts.length === 4 ||
    (parts.length === 5 && (parts[4] === 'new' || isPortfolioId(parts[4]!))) ||
    (parts.length === 6 && isPortfolioId(parts[4]!) && parts[5] === 'correct')
  )
}

function safeAdminPath(path: string) {
  if (path === '/instruments/import') return true
  const asset = /^\/instruments\/([^/]+)\/edit$/.exec(path)?.[1]
  if (asset) return isPortfolioId(asset)
  const [root, admin, accounts, id, ...rest] = path.split('/')
  return (
    root === '' &&
    admin === 'admin' &&
    accounts === 'accounts' &&
    (id === undefined || id === 'new' || isPortfolioId(id)) &&
    !rest.length
  )
}

// Portfolio features, which administrators cannot open.
function safeUserPath(path: string) {
  return (
    path === '/portfolios' ||
    path === '/portfolios/new' ||
    (path.startsWith('/portfolios/') && safePortfolioPath(path)) ||
    /^\/tax-settings(?:\/\d{4})?$/.test(path) ||
    path === '/annual-summaries' ||
    path === '/annual-summaries/new' ||
    (path.startsWith('/annual-summaries/') &&
      isPortfolioId(path.slice('/annual-summaries/'.length)))
  )
}

export function LoginPage() {
  const { status, account, expired, busy, store } = useAuth()
  const { t, i18n } = useTranslation()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const from: unknown = location.state?.from
  // Explicit route allowlist prevents protocol-relative/open redirects.
  const destination =
    typeof from === 'string' &&
    (from === '/connection' ||
      from === '/account' ||
      from === '/instruments' ||
      safeInstrumentPath(from) ||
      (account?.role === 'SuperAdmin' && safeAdminPath(from)) ||
      (account?.role === 'User' && safeUserPath(from)))
      ? from
      : '/'
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    try {
      const signedIn = await store.login(email, password)
      if (signedIn)
        await i18n.changeLanguage(fromApiLanguage(signedIn.preferredLanguage))
    } catch (failure) {
      setError(authErrorKey(failure, true))
    } finally {
      setPassword('')
    }
  }
  if (status === 'loading' || status === 'unavailable') return <SessionStatus />
  if (account) return <Navigate to={destination} replace />
  return (
    <div className="page auth-page">
      <section className="auth-intro">
        <LockKeyhole size={32} aria-hidden="true" />
        <p className="eyebrow">{t('auth.eyebrow')}</p>
        <h1>{t('auth.title')}</h1>
        <p className="intro-copy">{t('auth.subtitle')}</p>
        <div className="auth-note">
          <h2>{t('auth.inviteTitle')}</h2>
          <p>{t('auth.inviteBody')}</p>
        </div>
      </section>
      <form
        className="auth-form"
        onSubmit={(event) => void submit(event)}
        aria-label={t('auth.title')}
        aria-busy={busy}
      >
        <h2>{t('auth.formTitle')}</h2>
        {expired && (
          <p className="notice" role="status">
            {t('auth.expired')}
          </p>
        )}
        {error && (
          <p className="form-error" role="alert">
            {t(error)}
          </p>
        )}
        <div className="field">
          <label htmlFor="login-email">{t('auth.email')}</label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="username"
            required
            maxLength={256}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy}
            autoCapitalize="none"
            spellCheck={false}
          />
        </div>
        <div className="field">
          <label htmlFor="login-password">{t('auth.password')}</label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={256}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={busy}
          />
        </div>
        <Button type="submit" disabled={busy}>
          {t(busy ? 'auth.signingIn' : 'auth.signIn')}
        </Button>
        <p className="form-help">{t('auth.passwordHelp')}</p>
      </form>
    </div>
  )
}
