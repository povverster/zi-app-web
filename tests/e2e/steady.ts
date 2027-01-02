import { expect, type Locator, type Page } from '@playwright/test'

/** The texts above a chart must keep their places while people move over it. */
export async function expectSteady(page: Page, plot: Locator) {
  const text = page.locator('.chart figcaption')
  const places = () =>
    text.evaluate((caption) =>
      [caption, ...caption.querySelectorAll('strong, li, .steady')].map(
        (item) => {
          const box = item.getBoundingClientRect()
          return [box.left, box.top, box.width, box.height]
            .map(Math.round)
            .join(' ')
        },
      ),
    )
  await plot.scrollIntoViewIfNeeded()
  const before = await places()
  const seen = new Set<string | null>()
  const box = (await plot.boundingBox())!
  for (let step = 0; step <= 30; step++) {
    await page.mouse.move(
      box.x + 1 + ((box.width - 2) * step) / 30,
      box.y + box.height / 2,
    )
    seen.add(await text.textContent())
    expect(await places()).toEqual(before)
  }
  expect(seen.size).toBeGreaterThan(10)
  await page.mouse.move(0, 0)
}
