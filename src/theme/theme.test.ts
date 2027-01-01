import { expect, it } from 'vitest'
import { lookResources } from '../i18n/look-resources'
import { defaultLook, readPersonalization, showLook, themes } from './theme'

it('ignores settings that this version does not know, so they never block a sign-in', () => {
  const saved = { mode: 'Dark', theme: 'custom', hue: 359 }
  expect(readPersonalization({ ...saved, later: 1 })).toEqual(saved)
  for (const value of [
    undefined,
    null,
    'Dark',
    {},
    { mode: 'dark', theme: 'plaid', hue: 360 },
    { mode: 1, theme: null, hue: '10' },
    { hue: -1 },
    { hue: 1.5 },
  ])
    expect(readPersonalization(value)).toEqual(defaultLook)
})

it('leaves nothing on the page or the device after the default is back', () => {
  const root = document.documentElement
  showLook({ mode: 'Light', theme: 'custom', hue: 0 })
  expect({ ...root.dataset }).toEqual({ mode: 'Light', theme: 'custom' })
  expect(root.style.getPropertyValue('--own-hue')).toBe('0')
  expect(localStorage).toHaveLength(1)
  showLook(defaultLook)
  expect({ ...root.dataset }).toEqual({})
  expect(root.style.getPropertyValue('--own-hue')).toBe('')
  expect(localStorage).toHaveLength(0)
})

it('names every theme in every language', () => {
  for (const texts of Object.values(lookResources))
    expect(
      Object.keys(texts).filter((key) => key.startsWith('color.')),
    ).toEqual(themes.map((theme) => `color.${theme}`))
})
