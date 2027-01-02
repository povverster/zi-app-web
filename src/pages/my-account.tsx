import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/context'
import { isStrongPassword, readAccount, type Account } from '../auth/contracts'
import { useAccountWrite } from '../auth/use-account-write'
import {
  AccountField,
  AccountForm,
  LanguageField,
} from '../components/account-form'
import { fromApiLanguage, toApiLanguage } from '../i18n/languages'
import { LookForm } from '../theme/look-form'

function DetailsForm({ account }: { account: Account }) {
  const { i18n } = useTranslation()
  const { store } = useAuth()
  const [name, setName] = useState(account.displayName)
  const [email, setEmail] = useState(account.email)
  const [language, setLanguage] = useState(
    fromApiLanguage(account.preferredLanguage)!,
  )
  const [password, setPassword] = useState('')
  const [saved, setSaved] = useState('')
  const write = useAccountWrite()
  const emailChanges = email.trim() !== account.email
  function submit() {
    setSaved('')
    if (!name.trim() || !email.trim()) {
      write.setError('accounts.required')
      return
    }
    void write
      .submit(
        'PUT',
        '/api/account',
        {
          displayName: name.trim(),
          email: email.trim(),
          preferredLanguage: toApiLanguage(language),
          ...(emailChanges ? { currentPassword: password } : {}),
        },
        (response) => {
          const result = readAccount(response)
          store.accountSaved(result)
          if (result.preferredLanguage !== account.preferredLanguage)
            void i18n.changeLanguage(language)
          setName(result.displayName)
          setEmail(result.email)
          setSaved('acct.saved')
        },
      )
      .finally(() => setPassword(''))
  }
  return (
    <AccountForm
      title="acct.details"
      action="acct.save"
      busy={write.busy}
      error={write.error}
      saved={saved}
      onSubmit={submit}
    >
      <AccountField
        id="my-name"
        label="accounts.name"
        maxLength={200}
        autoComplete="name"
        value={name}
        onValue={setName}
      />
      <AccountField
        id="my-email"
        label="auth.email"
        type="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        invalid={write.error === 'acct.emailTaken'}
        value={email}
        onValue={setEmail}
      />
      {emailChanges && (
        <AccountField
          id="email-password"
          label="acct.currentPassword"
          help="acct.emailNeedsPassword"
          type="password"
          autoComplete="current-password"
          invalid={write.error === 'acct.wrongPassword'}
          value={password}
          onValue={setPassword}
        />
      )}
      <LanguageField id="my-language" value={language} onValue={setLanguage} />
    </AccountForm>
  )
}

function PasswordForm() {
  const { store } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [repeated, setRepeated] = useState('')
  const [saved, setSaved] = useState('')
  const write = useAccountWrite()
  function submit() {
    setSaved('')
    if (!isStrongPassword(next)) {
      write.setError('accounts.passwordRules')
      document.getElementById('new-password')?.focus()
      return
    }
    if (next !== repeated) {
      write.setError('acct.mismatch')
      document.getElementById('repeat-password')?.focus()
      return
    }
    void write
      .submit(
        'POST',
        '/api/account/password',
        { currentPassword: current, newPassword: next },
        (response) => {
          store.accountSaved(readAccount(response))
          setSaved('acct.passwordSaved')
        },
      )
      .finally(() => {
        setCurrent('')
        setNext('')
        setRepeated('')
      })
  }
  return (
    <AccountForm
      title="acct.password"
      action="acct.password"
      help="acct.passwordHelp"
      busy={write.busy}
      error={write.error}
      saved={saved}
      onSubmit={submit}
    >
      <AccountField
        id="current-password"
        label="acct.currentPassword"
        type="password"
        autoComplete="current-password"
        invalid={write.error === 'acct.wrongPassword'}
        value={current}
        onValue={setCurrent}
      />
      <AccountField
        id="new-password"
        label="acct.newPassword"
        help="accounts.passwordRules"
        type="password"
        autoComplete="new-password"
        minLength={12}
        invalid={write.error === 'accounts.passwordRules'}
        value={next}
        onValue={setNext}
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

export function MyAccountPage() {
  const { t } = useTranslation()
  const { account } = useAuth()
  if (!account) return null
  return (
    <div className="page account-page">
      <div className="page-intro">
        <h1>{t('acct.title')}</h1>
        <p className="intro-copy">{t('acct.subtitle')}</p>
      </div>
      <DetailsForm account={account} />
      <LookForm account={account} />
      <PasswordForm />
    </div>
  )
}
