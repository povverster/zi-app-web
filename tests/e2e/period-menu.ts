import { expect, type Page } from '@playwright/test'
import { resources } from '../../src/i18n/resources'

/** All months, quarters and years of these years, newest first. */
export const calendarPeriods = (years: number[]) =>
  years.flatMap((year) =>
    [12, 3, 1].flatMap((length) =>
      Array.from({ length: 12 / length }, (_, i) => ({
        from: new Date(Date.UTC(year, 12 - (i + 1) * length, 1))
          .toISOString()
          .slice(0, 10),
        to: new Date(Date.UTC(year, 12 - i * length, 0))
          .toISOString()
          .slice(0, 10),
      })),
    ),
  )

/** Opens every list of the menu, checks that it fits and then chooses the first quarter of it. */
export async function checkPeriodMenu(
  page: Page,
  language: 'en' | 'uk' | 'ru',
  verify: (name: string) => Promise<void>,
) {
  const t = resources[language].translation
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true })
  const list = page.locator('.period-list')
  const fits = async (name: string) => {
    const box = (await list.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width)
    await verify(language + '-period-' + name)
  }
  await button(t['rp.period'] + ' ' + t['pd.all']).click()
  await expect(button(t['pd.all'])).toBeFocused()
  await fits('menu')
  await button(t['pd.dates']).click()
  await button(t['pd.apply']).scrollIntoViewIfNeeded()
  await page.getByLabel(t['rp.from']).fill('')
  await button(t['pd.apply']).click()
  await expect(list.getByRole('alert')).toHaveText(t['pd.error'])
  await fits('dates')
  await button(t['pd.back'].replace('{{title}}', t['pd.dates'])).click()
  await button(t['pd.month']).click()
  await fits('months')
  await page.keyboard.press('Escape')
  await expect(list).toHaveCount(0)
  await button(t['rp.period'] + ' ' + t['pd.all']).click()
  await button(t['pd.quarter']).click()
  await list.getByRole('listitem').first().getByRole('button').click()
  await expect(list).toHaveCount(0)
}
