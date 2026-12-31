import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ArrowRight, UserPlus } from 'lucide-react'
import { postApiJson } from '../api/client'
import { isPortfolioId as isAccountId } from '../api/portfolios'
import { useAuth } from '../auth/context'
import {
  isStrongPassword,
  readAccount,
  readManagedAccount,
  readManagedAccountPage,
  type Account,
  type AccountRole,
  type ManagedAccount,
} from '../auth/contracts'
import { accountErrorKey, authErrorKey } from '../auth/errors'
import { useAccountWrite } from '../auth/use-account-write'
import { AccountField, AccountForm } from '../components/account-form'
import { ApiRead } from '../components/api-read'
import { languages, toApiLanguage, type Language } from '../i18n/languages'
import { Button } from '../components/ui/button'

const accountsPath = '/api/admin/accounts'
const pageSize = 20

function AllAccounts() {
  const { t } = useTranslation()
  return (
    <Link className="portfolio-back" to="/admin/accounts">
      <ArrowLeft size={16} aria-hidden="true" />
      {t('acct.all')}
    </Link>
  )
}

export function AccountsPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const state = useLocation().state as { deleted?: string } | null
  const deleted = state?.deleted
  const raw = Number(params.get('page'))
  const page = Number.isSafeInteger(raw) && raw >= 1 && raw <= 1e6 ? raw : 1
  const show = (next: number) =>
    setParams(next > 1 ? { page: String(next) } : {})
  const path = accountsPath + '?page=' + page + '&pageSize=' + pageSize
  return (
    <section className="page portfolio-page">
      <p className="eyebrow">{t('accounts.eyebrow')}</p>
      <div className="portfolio-toolbar">
        <h1>{t('acct.listTitle')}</h1>
        <Button asChild>
          <Link to="/admin/accounts/new">
            <UserPlus size={17} aria-hidden="true" />
            {t('accounts.create')}
          </Link>
        </Button>
      </div>
      <p className="intro-copy">{t('acct.listSubtitle')}</p>
      {deleted && (
        <p className="notice account-deleted" role="status">
          {t('acct.deleted', { name: deleted })}
        </p>
      )}
      <div className="portfolio-panel">
        <ApiRead
          key={path}
          path={path}
          parse={readManagedAccountPage}
          errorKey={accountErrorKey}
        >
          {(data) => {
            const pages = Math.max(1, Math.ceil(data.totalCount / pageSize))
            return (
              <>
                {data.items.length ? (
                  <ul className="portfolio-list account-list">
                    {data.items.map((row) => (
                      <li key={row.id}>
                        <Link to={'/admin/accounts/' + row.id}>
                          <span className="account-person">
                            <strong>{row.displayName}</strong>
                            <span>{row.email}</span>
                          </span>
                          <span>{t(roleKey(row.role))}</span>
                          <span
                            className={
                              row.isActive ? undefined : 'account-disabled'
                            }
                          >
                            {t(row.isActive ? 'acct.active' : 'acct.disabled')}
                          </span>
                          <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>{t(page > 1 ? 'pf.emptyPage' : 'acct.empty')}</p>
                )}
                {page > pages ? (
                  <Button variant="secondary" onClick={() => show(1)}>
                    {t('pf.first')}
                  </Button>
                ) : (
                  pages > 1 && (
                    <div className="portfolio-actions portfolio-pagination">
                      <Button
                        variant="secondary"
                        disabled={page === 1}
                        onClick={() => show(page - 1)}
                      >
                        {t('pf.previous')}
                      </Button>
                      <span>{t('pf.page', { page, total: pages })}</span>
                      <Button
                        variant="secondary"
                        disabled={page >= pages}
                        onClick={() => show(page + 1)}
                      >
                        {t('pf.next')}
                      </Button>
                    </div>
                  )
                )}
              </>
            )
          }}
        </ApiRead>
      </div>
    </section>
  )
}

const roleKey = (role: AccountRole) =>
  role === 'SuperAdmin' ? 'accounts.admin' : 'accounts.user'

export function AccountDetailPage() {
  const { t } = useTranslation()
  const { id = '' } = useParams()
  return (
    <section className="page portfolio-page">
      <AllAccounts />
      {isAccountId(id) ? (
        <ApiRead
          key={id}
          path={accountsPath + '/' + id}
          parse={readManagedAccount}
          errorKey={accountErrorKey}
        >
          {(account) => <AccountManager initial={account} />}
        </ApiRead>
      ) : (
        <h1>{t('acct.missing')}</h1>
      )}
    </section>
  )
}

type SectionProps = {
  account: ManagedAccount
  onSaved: (account: ManagedAccount) => void
}

function AccountManager({ initial }: { initial: ManagedAccount }) {
  const { t, i18n } = useTranslation()
  const [account, setAccount] = useState(initial)
  return (
    <>
      <h1>{account.displayName}</h1>
      <dl className="portfolio-metadata account-metadata">
        {[
          [
            'acct.status',
            t(account.isActive ? 'acct.active' : 'acct.disabled'),
          ],
          ['accounts.role', t(roleKey(account.role))],
          [
            'accounts.language',
            languages.find((l) => l.apiValue === account.preferredLanguage)
              ?.label,
          ],
          [
            'acct.created',
            new Intl.DateTimeFormat(i18n.resolvedLanguage, {
              dateStyle: 'medium',
            }).format(new Date(account.createdAtUtc)),
          ],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{t(label!)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <DetailsForm account={account} onSaved={setAccount} />
      <ResetPasswordForm account={account} onSaved={setAccount} />
      <DangerZone account={account} onSaved={setAccount} />
    </>
  )
}

function DetailsForm({ account, onSaved }: SectionProps) {
  const { t } = useTranslation()
  const [name, setName] = useState(account.displayName)
  const [email, setEmail] = useState(account.email)
  const [role, setRole] = useState(account.role)
  const [confirmed, setConfirmed] = useState(false)
  const [saved, setSaved] = useState('')
  const write = useAccountWrite()
  const roleChanges = role !== account.role
  function submit() {
    setSaved('')
    if (!name.trim() || !email.trim()) {
      write.setError('accounts.required')
      return
    }
    void write.submit(
      'PUT',
      accountsPath + '/' + account.id,
      { displayName: name.trim(), email: email.trim(), role },
      (response) => {
        const result = readManagedAccount(response)
        onSaved(result)
        setName(result.displayName)
        setEmail(result.email)
        setConfirmed(false)
        setSaved('acct.saved')
      },
    )
  }
  return (
    <AccountForm
      title="acct.editTitle"
      action="acct.save"
      help="acct.signOutHelp"
      busy={write.busy}
      error={write.error}
      saved={saved}
      onSubmit={submit}
    >
      <AccountField
        id="account-name"
        label="accounts.name"
        maxLength={200}
        autoComplete="off"
        value={name}
        onValue={setName}
      />
      <AccountField
        id="account-email"
        label="auth.email"
        type="email"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        invalid={write.error === 'acct.emailTaken'}
        value={email}
        onValue={setEmail}
      />
      <div className="field">
        <label htmlFor="account-role">{t('accounts.role')}</label>
        <select
          id="account-role"
          value={role}
          onChange={(event) => {
            setRole(event.target.value as AccountRole)
            setConfirmed(false)
          }}
        >
          <option value="User">{t('accounts.user')}</option>
          <option value="SuperAdmin">{t('accounts.admin')}</option>
        </select>
      </div>
      {roleChanges && (
        <p className="notice">
          {t(role === 'SuperAdmin' ? 'acct.toAdmin' : 'acct.toUser')}
        </p>
      )}
      {roleChanges && role === 'SuperAdmin' && (
        <label className="confirm-admin">
          <input
            type="checkbox"
            checked={confirmed}
            required
            onChange={(event) => setConfirmed(event.target.checked)}
          />
          {t('acct.confirmAdmin')}
        </label>
      )}
    </AccountForm>
  )
}

function ResetPasswordForm({ account, onSaved }: SectionProps) {
  const [password, setPassword] = useState('')
  const [repeated, setRepeated] = useState('')
  const [saved, setSaved] = useState('')
  const write = useAccountWrite()
  function submit() {
    setSaved('')
    if (!isStrongPassword(password)) {
      write.setError('accounts.passwordRules')
      document.getElementById('reset-password')?.focus()
      return
    }
    if (password !== repeated) {
      write.setError('acct.mismatch')
      document.getElementById('repeat-password')?.focus()
      return
    }
    void write
      .submit(
        'POST',
        accountsPath + '/' + account.id + '/password',
        { newPassword: password },
        (response) => {
          onSaved(readManagedAccount(response))
          setSaved('acct.resetSaved')
        },
      )
      .finally(() => {
        setPassword('')
        setRepeated('')
      })
  }
  return (
    <AccountForm
      title="acct.reset"
      action="acct.reset"
      help="acct.resetHelp"
      busy={write.busy}
      error={write.error}
      saved={saved}
      onSubmit={submit}
    >
      <AccountField
        id="reset-password"
        label="acct.newPassword"
        help="accounts.passwordRules"
        type="password"
        autoComplete="new-password"
        minLength={12}
        invalid={write.error === 'accounts.passwordRules'}
        value={password}
        onValue={setPassword}
      />
      <AccountField
        id="repeat-password"
        label="acct.repeatPassword"
        type="password"
        autoComplete="new-password"
        invalid={write.error === 'acct.mismatch'}
        value={repeated}
        onValue={setRepeated}
      />
    </AccountForm>
  )
}

// A page shows repeated spaces as one, so that is the only way to type them.
const singleSpaced = (name: string) => name.trim().split(/\s+/).join(' ')

function DangerZone({ account, onSaved }: SectionProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState<'disable' | 'delete' | ''>('')
  const [typed, setTyped] = useState('')
  const [saved, setSaved] = useState('')
  const write = useAccountWrite()
  const path = accountsPath + '/' + account.id
  const matches = singleSpaced(typed) === singleSpaced(account.displayName)
  function open(action: typeof confirming) {
    write.setError('')
    setSaved('')
    setTyped('')
    setConfirming(action)
  }
  function setActive(action: 'disable' | 'enable') {
    setSaved('')
    void write.submit('POST', path + '/' + action, undefined, (response) => {
      onSaved(readManagedAccount(response))
      setConfirming('')
      setSaved('acct.saved')
    })
  }
  function remove() {
    void write.submit(
      'POST',
      path + '/delete',
      { confirmName: singleSpaced(typed) },
      () =>
        void navigate('/admin/accounts', {
          replace: true,
          state: { deleted: account.displayName },
        }),
    )
  }
  const confirmation = (action: 'disable' | 'delete', run: () => void) =>
    confirming === action ? (
      <form
        className="danger-confirm"
        aria-label={t('acct.' + action)}
        aria-busy={write.busy}
        onSubmit={(event) => {
          event.preventDefault()
          if (matches) run()
        }}
      >
        {action === 'delete' && (
          <p>
            {t('acct.deleteWarning', {
              name: account.displayName,
              email: account.email,
            })}
          </p>
        )}
        <fieldset disabled={write.busy}>
          <legend className="sr-only">{t('acct.' + action)}</legend>
          <div className="field">
            <label htmlFor="confirm-name">
              {t('acct.typeName', { name: account.displayName })}
            </label>
            <input
              id="confirm-name"
              autoFocus
              required
              maxLength={200}
              autoComplete="off"
              spellCheck={false}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              // Typing the name by hand is the confirmation.
              onPaste={(event) => event.preventDefault()}
              onDrop={(event) => event.preventDefault()}
            />
          </div>
          <div className="portfolio-actions">
            <Button variant="secondary" onClick={() => open('')}>
              {t('acct.cancel')}
            </Button>
            <Button type="submit" variant="danger" disabled={!matches}>
              {t(write.busy ? 'acct.saving' : 'acct.' + action)}
            </Button>
          </div>
        </fieldset>
      </form>
    ) : (
      <Button
        variant="dangerOutline"
        disabled={write.busy}
        onClick={() => open(action)}
      >
        {t('acct.' + action)}
      </Button>
    )
  return (
    <section
      className="auth-form account-form danger-zone"
      aria-labelledby="danger-title"
    >
      <h2 id="danger-title">{t('acct.danger')}</h2>
      {write.error && (
        <p className="form-error" role="alert">
          {t(write.error)}
        </p>
      )}
      {saved && (
        <p className="notice" role="status">
          {t(saved)}
        </p>
      )}
      <div className="danger-action">
        <p className="account-access-help">
          {t(account.isActive ? 'acct.disableHelp' : 'acct.enableHelp')}
        </p>
        {account.isActive ? (
          confirmation('disable', () => setActive('disable'))
        ) : (
          <Button disabled={write.busy} onClick={() => setActive('enable')}>
            {t('acct.enable')}
          </Button>
        )}
      </div>
      <div className="danger-action">
        <p className="account-access-help">{t('acct.deleteHelp')}</p>
        {confirmation('delete', remove)}
      </div>
    </section>
  )
}

export function AccountCreatePage() {
  const { t } = useTranslation()
  const { account: actor } = useAuth()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [repeated, setRepeated] = useState('')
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
    if (!isStrongPassword(password)) {
      document.getElementById('account-password')?.focus()
      setError('accounts.passwordRules')
      return
    }
    if (password !== repeated) {
      document.getElementById('account-repeat-password')?.focus()
      setError('acct.mismatch')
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
        setRepeated('')
      }
      pending.current = null
    }
  }
  return (
    <div className="page account-page">
      <AllAccounts />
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
          <AccountField
            id="account-repeat-password"
            label="accounts.repeatPassword"
            type="password"
            autoComplete="new-password"
            invalid={error === 'acct.mismatch'}
            value={repeated}
            onValue={(value) => {
              setRepeated(value)
              if (error === 'acct.mismatch') setError('')
            }}
          />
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
