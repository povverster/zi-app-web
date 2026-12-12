import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { postApiJson } from '../api/client'
import { useAuth } from '../auth/context'
import { readAccount, type Account, type AccountRole } from '../auth/contracts'
import { authErrorKey } from '../auth/errors'
import { languages, toApiLanguage, type Language } from '../i18n/languages'
import { Button } from '../components/ui/button'

export function AccountsPage() {
  const { t } = useTranslation()
  const { account: actor } = useAuth()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<AccountRole>('User')
  const [language, setLanguage] = useState<Language>('en')
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState<Account | null>(null)
  const success = useRef<HTMLElement>(null)
  useEffect(() => {
    if (created) success.current?.focus()
  }, [created])
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current || actor?.role !== 'SuperAdmin') return
    setError('')
    setCreated(null)
    if (!name.trim() || !email.trim()) {
      document
        .getElementById(name.trim() ? 'account-email' : 'account-name')
        ?.focus()
      setError('accounts.required')
      return
    }
    if (
      password.length < 12 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^a-zA-Z0-9]/.test(password)
    ) {
      document.getElementById('account-password')?.focus()
      setError('accounts.passwordRules')
      return
    }
    if (role === 'SuperAdmin' && !confirmed) {
      setError('accounts.confirmAdmin')
      return
    }
    const request = new AbortController()
    pending.current = request
    setBusy(true)
    try {
      const result = readAccount(
        await postApiJson(
          '/api/admin/accounts',
          {
            email: email.trim(),
            displayName: name.trim(),
            password,
            role,
            preferredLanguage: toApiLanguage(language),
          },
          { signal: request.signal },
        ),
      )
      if (request.signal.aborted) return
      setCreated(result)
      setEmail('')
      setName('')
      setRole('User')
      setConfirmed(false)
    } catch (failure) {
      if (!request.signal.aborted) setError(authErrorKey(failure))
    } finally {
      if (!request.signal.aborted) {
        setBusy(false)
        setPassword('')
      }
      pending.current = null
    }
  }
  return (
    <div className="page account-page">
      <div className="page-intro">
        <p className="eyebrow">{t('accounts.eyebrow')}</p>
        <h1>{t('accounts.title')}</h1>
        <p className="intro-copy">{t('accounts.subtitle')}</p>
      </div>
      {created && (
        <section
          className="success-panel"
          role="status"
          tabIndex={-1}
          ref={success}
        >
          <h2>{t('accounts.created')}</h2>
          <p>
            {created.displayName} — {created.email}
          </p>
          <p>{t('accounts.shareSafely')}</p>
        </section>
      )}
      <form
        className="auth-form account-form"
        onSubmit={(event) => void submit(event)}
        aria-label={t('accounts.title')}
        aria-busy={busy}
      >
        {error && (
          <p className="form-error" role="alert">
            {t(error)}
          </p>
        )}
        <fieldset disabled={busy}>
          <legend className="sr-only">{t('accounts.details')}</legend>
          <div className="field">
            <label htmlFor="account-name">{t('accounts.name')}</label>
            <input
              id="account-name"
              required
              maxLength={200}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="field">
            <label htmlFor="account-email">{t('auth.email')}</label>
            <input
              id="account-email"
              type="email"
              required
              maxLength={256}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
            />
          </div>
          <div className="field">
            <label htmlFor="account-password">{t('auth.password')}</label>
            <input
              id="account-password"
              aria-invalid={error === 'accounts.passwordRules' || undefined}
              type="password"
              required
              minLength={12}
              maxLength={256}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                if (error === 'accounts.passwordRules') setError('')
              }}
              autoComplete="new-password"
              aria-describedby="password-rules"
            />
            <p id="password-rules" className="form-help">
              {t('accounts.passwordRules')}
            </p>
          </div>
          <div className="form-columns">
            <div className="field">
              <label htmlFor="account-role">{t('accounts.role')}</label>
              <select
                id="account-role"
                value={role}
                onChange={(e) => {
                  setRole(e.target.value as AccountRole)
                  setConfirmed(false)
                }}
              >
                <option value="User">{t('accounts.user')}</option>
                <option value="SuperAdmin">{t('accounts.admin')}</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="account-language">{t('accounts.language')}</label>
              <select
                id="account-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
              >
                {languages.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {role === 'SuperAdmin' && (
            <label className="confirm-admin">
              <input
                type="checkbox"
                checked={confirmed}
                required
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              {t('accounts.confirmAdmin')}
            </label>
          )}
          <Button type="submit" disabled={busy}>
            {t(busy ? 'accounts.creating' : 'accounts.create')}
          </Button>
        </fieldset>
        <p className="form-help">{t('accounts.noEmail')}</p>
      </form>
    </div>
  )
}
