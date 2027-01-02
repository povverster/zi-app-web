import type { ComponentProps, FormEvent, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { isLanguage, languages, type Language } from '../i18n/languages'
import { Button } from './ui/button'

export function AccountForm({
  title,
  busy,
  error,
  saved,
  action,
  help,
  fields = 'form-fields',
  onSubmit,
  children,
}: {
  title: string
  busy: boolean
  error: string
  saved: string
  action: string
  help?: string
  /** The number of fields in a row, see styles.css. */
  fields?: 'form-fields' | 'form-fields three-fields'
  onSubmit: () => void
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <form
      className="portfolio-panel account-form"
      aria-label={t(title)}
      aria-busy={busy}
      onSubmit={(event: FormEvent) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <h2>{t(title)}</h2>
      {error && (
        <p className="form-error" role="alert">
          {t(error)}
        </p>
      )}
      {saved && (
        <p className="notice" role="status">
          {t(saved)}
        </p>
      )}
      <fieldset disabled={busy} className={fields}>
        <legend className="sr-only">{t(title)}</legend>
        {children}
        <Button type="submit" disabled={busy}>
          {t(busy ? 'acct.saving' : action)}
        </Button>
      </fieldset>
      {help && <p className="form-help">{t(help)}</p>}
    </form>
  )
}

export function AccountField({
  id,
  label,
  help,
  invalid,
  onValue,
  ...input
}: Omit<ComponentProps<'input'>, 'onChange'> & {
  id: string
  label: string
  help?: string
  invalid?: boolean
  onValue: (value: string) => void
}) {
  const { t } = useTranslation()
  return (
    <div className="field">
      <label htmlFor={id}>{t(label)}</label>
      <input
        id={id}
        required
        maxLength={256}
        aria-invalid={invalid || undefined}
        aria-describedby={help && id + '-help'}
        onChange={(event) => onValue(event.target.value)}
        {...input}
      />
      {help && (
        <p id={id + '-help'} className="form-help">
          {t(help)}
        </p>
      )}
    </div>
  )
}

export function LanguageField({
  id,
  value,
  onValue,
}: {
  id: string
  value: Language
  onValue: (value: Language) => void
}) {
  const { t } = useTranslation()
  return (
    <div className="field">
      <label htmlFor={id}>{t('accounts.language')}</label>
      <select
        id={id}
        value={value}
        aria-describedby={id + '-help'}
        onChange={(event) => {
          if (isLanguage(event.target.value)) onValue(event.target.value)
        }}
      >
        {languages.map(({ code, label }) => (
          <option key={code} value={code} lang={code}>
            {label}
          </option>
        ))}
      </select>
      <p id={id + '-help'} className="form-help">
        {t('accounts.languageHelp')}
      </p>
    </div>
  )
}
