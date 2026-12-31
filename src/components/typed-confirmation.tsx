import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from './ui/button'

// A page shows repeated spaces as one, so that is the only way to type them.
const singleSpaced = (text: string) => text.trim().split(/\s+/).join(' ')

export function TypedConfirmation({
  action,
  prompt,
  expected,
  busy,
  onCancel,
  onConfirm,
  children,
}: {
  action: string
  prompt: string
  expected: string
  busy: boolean
  onCancel: () => void
  onConfirm: (typed: string) => void
  children?: ReactNode
}) {
  const { t } = useTranslation()
  const [typed, setTyped] = useState('')
  const matches = singleSpaced(typed) === singleSpaced(expected)
  return (
    <form
      className="danger-confirm"
      aria-label={action}
      aria-busy={busy}
      onSubmit={(event) => {
        event.preventDefault()
        if (matches) onConfirm(singleSpaced(typed))
      }}
    >
      {children}
      <fieldset disabled={busy}>
        <legend className="sr-only">{action}</legend>
        <div className="field">
          <label htmlFor="typed-confirmation">{prompt}</label>
          <input
            id="typed-confirmation"
            autoFocus
            required
            maxLength={200}
            autoComplete="off"
            spellCheck={false}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            // Typing the text by hand is the confirmation.
            onPaste={(event) => event.preventDefault()}
            onDrop={(event) => event.preventDefault()}
          />
        </div>
        <div className="portfolio-actions">
          <Button variant="secondary" onClick={onCancel}>
            {t('acct.cancel')}
          </Button>
          <Button type="submit" variant="danger" disabled={!matches}>
            {busy ? t('acct.saving') : action}
          </Button>
        </div>
      </fieldset>
    </form>
  )
}
