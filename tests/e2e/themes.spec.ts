import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { resources } from '../../src/i18n/resources'
import { languages } from '../../src/i18n/languages'
import { modes, themes, type Personalization } from '../../src/theme/theme'
import { testAccount, testAdmin } from '../../src/test/accounts'

/** Text and background, with the contrast that WCAG AA asks for: 4.5 for text, 3 for borders of fields and the focus frame. */
const pairs = [
  ...['canvas', 'surface', 'soft', 'tint'].flatMap((background) => [
    ['ink', background, 4.5] as const,
    ['muted', background, 4.5] as const,
    ['accent', background, 4.5] as const,
    ['focus', background, 3] as const,
  ]),
  ['on-accent', 'accent', 4.5],
  ['on-accent', 'accent-strong', 4.5],
  ['ink', 'accent-soft', 4.5],
  ['on-accent', 'danger', 4.5],
  ['on-accent', 'danger-strong', 4.5],
  ['danger', 'surface', 4.5],
  ['danger', 'canvas', 4.5],
  ['danger', 'danger-soft', 4.5],
  ['danger-strong', 'surface', 4.5],
  ['danger-strong', 'danger-soft', 4.5],
  ['ink', 'danger-soft', 4.5],
  ['warning', 'warning-soft', 4.5],
  ['ink', 'warning-soft', 4.5],
  ['accent', 'warning-soft', 4.5],
  ['success', 'success-soft', 4.5],
  ['edge', 'surface', 3],
  ['edge', 'canvas', 3],
  ['series-0', 'surface', 3],
  ['series-1', 'surface', 3],
] as const

// Small texts on a dark page need more than that, or they look too dark.
const leastOnDark = { muted: 8 } as Record<string, number | undefined>

async function serve(page: Page, account = testAccount) {
  let look: Personalization = account.personalization
  let signedIn = true
  const saved: unknown[] = []
  await page.route('**/api/auth/csrf', (route) =>
    route.fulfill({ json: { token: 'fresh' } }),
  )
  await page.route('**/api/auth/me', (route) =>
    signedIn
      ? route.fulfill({ json: { ...account, personalization: look } })
      : route.fulfill({ status: 401 }),
  )
  await page.route('**/api/auth/logout', (route) => {
    signedIn = false
    return route.fulfill({ status: 204 })
  })
  await page.route('**/api/account/personalization', (route) => {
    look = route.request().postDataJSON() as Personalization
    saved.push(look)
    return route.fulfill({ json: { ...account, personalization: look } })
  })
  return saved
}
const background = (page: Page) =>
  page.evaluate(() => {
    const pixel = document.createElement('canvas').getContext('2d')!
    pixel.fillStyle = getComputedStyle(document.body).backgroundColor
    pixel.fillRect(0, 0, 1, 1)
    return [...pixel.getImageData(0, 0, 1, 1).data].slice(0, 3)
  })
const isDark = async (page: Page) =>
  (await background(page)).every((channel) => channel < 80)
async function expectReadable(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  expect(violations).toEqual([])
}

test('every text is readable in every theme, light and dark', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'desktop-chromium', 'The colors are equal.')
  await serve(page)
  await page.goto('/')
  const looks = [
    ...themes
      .filter((theme) => theme !== 'custom')
      .map((theme) => ({ theme, hue: 0 })),
    ...Array.from({ length: 36 }, (_, step) => ({
      theme: 'custom',
      hue: step * 10,
    })),
  ]
  const { failures, accents } = await page.evaluate(
    ({ looks, modes, pairs, leastOnDark }) => {
      const root = document.documentElement
      const probe = document.body.appendChild(document.createElement('i'))
      const pixel = document
        .createElement('canvas')
        .getContext('2d', { willReadFrequently: true })!
      // What the screen shows, also for a color outside its range.
      const luminance = (name: string) => {
        probe.style.color = `var(--${name})`
        pixel.fillStyle = getComputedStyle(probe).color
        pixel.fillRect(0, 0, 1, 1)
        const [r, g, b] = [...pixel.getImageData(0, 0, 1, 1).data]
          .map((channel) => channel / 255)
          .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
      }
      const failures: string[] = []
      const accents = new Set<string>()
      for (const mode of modes)
        for (const { theme, hue } of looks) {
          root.dataset.mode = mode
          root.dataset.theme = theme
          root.style.setProperty('--own-hue', `${hue}`)
          probe.style.color = 'var(--accent)'
          accents.add(getComputedStyle(probe).color)
          for (const [text, behind, least] of pairs) {
            const [dark, light] = [luminance(text), luminance(behind)].sort(
              (a, b) => a - b,
            )
            const contrast = (light! + 0.05) / (dark! + 0.05)
            const needed = (mode === 'Dark' && leastOnDark[text]) || least
            if (!(contrast >= needed))
              failures.push(
                `${mode} ${theme} ${hue}: ${text} on ${behind} ${contrast.toFixed(2)}`,
              )
          }
        }
      return { failures, accents: accents.size }
    },
    { looks, modes, pairs, leastOnDark },
  )
  expect(failures).toEqual([])
  // Every theme really has its own colors in both modes.
  expect(accents).toBe(looks.length * 2)
})

test('the sign-in page is light or dark like the device', async ({
  page,
}, info) => {
  await page.route('**/api/auth/me', (route) => route.fulfill({ status: 401 }))
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    await page.goto('/login')
    await expect(page.locator('#login-email')).toBeVisible()
    const home = page.locator('.brand')
    await expect(home).toHaveAttribute('href', '/')
    await expect(home).toHaveAccessibleName(
      info.project.name === 'mobile-chromium'
        ? 'ZiApp.'
        : 'ZiApp. Investment workspace',
    )
    // A missing SVG fragment leaves the outer box intact but the drawing empty.
    await expect(home.locator('use')).toBeVisible()
    expect(await isDark(page)).toBe(colorScheme === 'dark')
    // Green is the default theme.
    const [red, green] = await background(page)
    expect(green!).toBeGreaterThan(red!)
    await expectReadable(page)
    await page.screenshot({ path: info.outputPath(`login-${colorScheme}.png`) })
  }
  // It also follows a change while the page is open.
  await page.emulateMedia({ colorScheme: 'light' })
  expect(await isDark(page)).toBe(false)
})

for (const account of [testAccount, testAdmin])
  test(`a ${account.role} keeps the chosen colors after a reload and after sign-out`, async ({
    page,
  }, info) => {
    await page.emulateMedia({ colorScheme: 'light' })
    const saved = await serve(page, account)
    await page.goto('/account')
    const look = page.getByRole('region', { name: 'Appearance' })
    await expect(look.getByRole('button', { name: 'System' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await look.getByRole('button', { name: 'Dark' }).click()
    await look.getByRole('button', { name: 'Blue' }).click()
    expect(await isDark(page)).toBe(true)
    await expect(look.getByRole('heading', { level: 3 }).last()).toHaveText(
      'Color theme: Blue',
    )
    // Both clicks are one request.
    await expect
      .poll(() => saved)
      .toEqual([{ mode: 'Dark', theme: 'blue', hue: null }])

    await look.getByRole('button', { name: 'Your own color' }).click()
    const slider = look.getByRole('slider')
    await slider.fill('320')
    await slider.press('ArrowRight')
    await expect
      .poll(() => saved.at(-1))
      .toEqual({ mode: 'Dark', theme: 'custom', hue: 321 })
    await expectReadable(page)
    await page.screenshot({
      path: info.outputPath('own.png'),
      fullPage: true,
    })
    const chosen = await background(page)

    // The colors are there before the session check has an answer.
    let answer = () => {}
    const waiting = new Promise<void>((resolve) => (answer = resolve))
    await page.route('**/api/auth/me', async (route) => {
      await waiting
      await route.fallback()
    })
    await page.reload()
    await expect(page.getByRole('status')).toBeVisible()
    expect(await background(page)).toEqual(chosen)
    answer()
    await expect(look).toBeVisible()
    expect(await background(page)).toEqual(chosen)

    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(page.locator('#login-email')).toBeVisible()
    expect(await background(page)).toEqual(chosen)
    await page.reload()
    await expect(page.locator('#login-email')).toBeVisible()
    expect(await background(page)).toEqual(chosen)
    await expectReadable(page)
    // The browser keeps the colors and the language, and nothing about the account.
    expect(await page.evaluate(() => ({ ...localStorage }))).toEqual({
      'ziapp.language': 'en',
      'ziapp.look': JSON.stringify({ mode: 'Dark', theme: 'custom', hue: 321 }),
    })
  })

test('the next person in the same browser gets their own colors', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.route('**/api/auth/me', (route) => route.fulfill({ status: 401 }))
  await page.goto('/login')
  await page.evaluate(() =>
    localStorage.setItem(
      'ziapp.look',
      JSON.stringify({ mode: 'Dark', theme: 'red', hue: null }),
    ),
  )
  await page.reload()
  await expect(page.locator('#login-email')).toBeVisible()
  expect(await isDark(page)).toBe(true)
  // This account never chose a color.
  await page.unroute('**/api/auth/me')
  await serve(page)
  await page.goto('/account')
  await expect(page.getByRole('region', { name: 'Appearance' })).toBeVisible()
  expect(await isDark(page)).toBe(false)
  expect(
    await page.evaluate(() => localStorage.getItem('ziapp.look')),
  ).toBeNull()
})

test('the picker fits every language and restores the default', async ({
  page,
}, info) => {
  const saved = await serve(page, {
    ...testAccount,
    personalization: { mode: 'Light', theme: 'purple', hue: 40 },
  })
  await page.goto('/account')
  if (info.project.name === 'mobile-chromium')
    await page.setViewportSize({ width: 320, height: 900 })
  for (const { code } of languages) {
    const t = resources[code].translation
    await page.locator('#language').selectOption(code)
    const look = page.getByRole('region', { name: t['look.title'] })
    for (const theme of themes)
      await expect(
        look.getByRole('button', { name: t[`color.${theme}`], exact: true }),
      ).toBeVisible()
    await look.getByRole('button', { name: t['look.light'] }).click()
    await expectReadable(page)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true)
    await look.screenshot({ path: info.outputPath(`${code}.png`) })
  }
  const t = resources.ru.translation
  await page.getByRole('button', { name: t['look.restore'] }).click()
  await expect
    .poll(() => saved.at(-1))
    .toEqual({ mode: null, theme: null, hue: null })
  await expect(
    page.getByRole('button', { name: t[`color.${themes[0]}`], exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  expect(
    await page.evaluate(() => ({ ...document.documentElement.dataset })),
  ).toEqual({})
})

test('colors that cannot be saved go back to the previous ones', async ({
  page,
}) => {
  await serve(page, {
    ...testAccount,
    personalization: { mode: 'Dark', theme: 'teal', hue: null },
  })
  let status = 500
  await page.route('**/api/account/personalization', (route) =>
    route.fulfill({ status }),
  )
  await page.goto('/account')
  const look = page.getByRole('region', { name: 'Appearance' })
  await expect(look.getByRole('button', { name: 'Teal' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  const before = await background(page)
  await look.getByRole('button', { name: 'Red' }).click()
  expect(await background(page)).not.toEqual(before)
  await expect(look.getByRole('alert')).toContainText('could not be saved')
  await expect(look.getByRole('button', { name: 'Teal' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(await background(page)).toEqual(before)

  // Also when the session has ended, which shows the sign-in page.
  status = 401
  await look.getByRole('button', { name: 'Red' }).click()
  await expect(page.locator('#login-email')).toBeVisible()
  await expect.poll(() => background(page)).toEqual(before)
})
