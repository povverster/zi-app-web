import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Monitor, Moon, Pipette, RotateCcw, Sun } from 'lucide-react'
import { writeApiJson } from '../api/client'
import { useAuth } from '../auth/context'
import { readAccount, type Account } from '../auth/contracts'
import { Button } from '../components/ui/button'
import {
  defaultHue,
  defaultLook,
  showLook,
  themes,
  type Personalization,
} from './theme'

const modeChoices = [
  { mode: null, label: 'look.system', Icon: Monitor },
  { mode: 'Light', label: 'look.light', Icon: Sun },
  { mode: 'Dark', label: 'look.dark', Icon: Moon },
] as const

/** Shows a choice at once and saves it shortly after, so moving the slider sends one request. */
function useLook(account: Account) {
  const { store } = useAuth()
  const [unsaved, setUnsaved] = useState<Personalization | null>(null)
  const [failed, setFailed] = useState(false)
  const latest = useRef<Personalization | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const queue = useRef(Promise.resolve())
  const look = unsaved ?? account.personalization
  async function save(wanted: Personalization) {
    if (latest.current !== wanted) return
    try {
      const saved = readAccount(
        await writeApiJson<unknown>(
          'PUT',
          '/api/account/personalization',
          wanted,
        ),
      )
      if (latest.current !== wanted) return
      store.accountSaved(saved)
    } catch {
      if (latest.current !== wanted) return
      // The session may have ended, and the colors stay after that.
      showLook((store.getSnapshot().account ?? account).personalization)
      setFailed(true)
    }
    setUnsaved(null)
  }
  function choose(change: Partial<Personalization>) {
    const wanted = { ...look, ...change }
    latest.current = wanted
    setUnsaved(wanted)
    setFailed(false)
    showLook(wanted)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      queue.current = queue.current.then(() => save(wanted))
    }, 300)
  }
  return { look, failed, choose }
}

export function LookForm({ account }: { account: Account }) {
  const { t } = useTranslation()
  const { look, failed, choose } = useLook(account)
  const theme = look.theme ?? themes[0]
  const hue = look.hue ?? defaultHue
  return (
    <section
      className="portfolio-panel account-form"
      aria-labelledby="look-title"
    >
      <h2 id="look-title">{t('look.title')}</h2>
      {failed && (
        <p className="form-error" role="alert">
          {t('look.failed')}
        </p>
      )}
      <div className="look-row">
        <div>
          <h3 id="look-mode">{t('look.mode')}</h3>
          <p className="form-help">{t('look.modeHelp')}</p>
        </div>
        <div className="switch" role="group" aria-labelledby="look-mode">
          {modeChoices.map(({ mode, label, Icon }) => (
            <button
              key={label}
              type="button"
              aria-pressed={look.mode === mode}
              onClick={() => choose({ mode })}
            >
              <Icon size={16} aria-hidden="true" />
              {t(label)}
            </button>
          ))}
        </div>
      </div>
      <div className="look-row">
        <h3>
          <span id="look-theme">{t('look.theme')}</span>: {t(`color.${theme}`)}
        </h3>
        <Button variant="secondary" onClick={() => choose(defaultLook)}>
          <RotateCcw size={16} aria-hidden="true" />
          {t('look.restore')}
        </Button>
      </div>
      <div className="themes" role="group" aria-labelledby="look-theme">
        {themes.map((name) => (
          <button
            key={name}
            type="button"
            data-theme={name}
            title={t(`color.${name}`)}
            aria-label={t(`color.${name}`)}
            aria-pressed={theme === name}
            onClick={() =>
              choose(name === 'custom' ? { theme: name, hue } : { theme: name })
            }
          >
            {name === 'custom' && <Pipette size={16} aria-hidden="true" />}
          </button>
        ))}
      </div>
      {theme === 'custom' && (
        <label className="own-color">
          {t('look.slider')}
          <input
            type="range"
            min={0}
            max={359}
            value={hue}
            onChange={(event) => choose({ hue: Number(event.target.value) })}
          />
        </label>
      )}
      <p className="form-help">{t('look.help')}</p>
    </section>
  )
}
