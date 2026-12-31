import type { ComponentProps, FormEvent, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from './ui/button'

export function AccountForm({
  title,
  busy,
  error,
  saved,
  action,
  help,
  onSubmit,
  children,
}: {
  title: string
  busy: boolean
  error: string
  saved: string
  action: string
  help?: string
  onSubmit: () => void
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <form
      className="auth-form account-form"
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
      <fieldset disabled={busy}>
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
