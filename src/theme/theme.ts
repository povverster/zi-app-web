// The names match the themes in theme.css and the texts color.* in the translations. The first one is the default.
export const themes = [
  'green',
  'graphite',
  'blue',
  'slate',
  'teal',
  'sage',
  'gold',
  'orange',
  'brown',
  'red',
  'rose',
  'pink',
  'purple',
  'custom',
] as const
export type Theme = (typeof themes)[number]
export const modes = ['Light', 'Dark'] as const

/** The personal settings of an account. Null follows the device or the app. */
export type Personalization = {
  mode: (typeof modes)[number] | null
  theme: Theme | null
  hue: number | null
}
export const defaultLook: Personalization = {
  mode: null,
  theme: null,
  hue: null,
}
export const defaultHue = 220

/** Colors must never stop a person from signing in, so an unknown setting counts as not set. */
export function readPersonalization(value: unknown): Personalization {
  const settings = (value ?? {}) as Record<keyof Personalization, unknown>
  const hue = settings.hue
  return {
    mode: modes.find((mode) => mode === settings.mode) ?? null,
    theme: themes.find((theme) => theme === settings.theme) ?? null,
    hue:
      typeof hue === 'number' && Number.isInteger(hue) && hue >= 0 && hue < 360
        ? hue
        : null,
  }
}

/** The colors last used in this browser, also after sign-out. The script in index.html reads them before the first paint. */
export const lookStorageKey = 'ziapp.look'

export function showLook(look: Personalization) {
  const root = document.documentElement
  if (look.mode) root.dataset.mode = look.mode
  else delete root.dataset.mode
  if (look.theme) root.dataset.theme = look.theme
  else delete root.dataset.theme
  root.style.setProperty('--own-hue', look.hue === null ? '' : `${look.hue}`)
  try {
    if (look.mode || look.theme)
      localStorage.setItem(lookStorageKey, JSON.stringify(look))
    else localStorage.removeItem(lookStorageKey)
  } catch {
    /* Without storage the colors appear after the session check. */
  }
}
