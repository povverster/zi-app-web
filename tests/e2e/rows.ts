import { expect, type Locator } from '@playwright/test'

/** Every second row has its own background, which also covers a cell that stays while the others move under it. */
export async function expectAlternatingRows(rows: Locator) {
  const colors = await rows.evaluateAll((items) =>
    items.map((row) => {
      const color = getComputedStyle(row).backgroundColor
      const first = getComputedStyle(row.firstElementChild!)
      return first.position === 'sticky' && first.backgroundColor !== color
        ? 'another color than its first cell'
        : color
    }),
  )
  const [odd, even] = colors
  expect(even).toBeTruthy()
  expect(even).not.toBe(odd)
  expect(colors).toEqual(colors.map((_, i) => (i % 2 ? even : odd)))
}

/** A row that looks like the block around it is hard to see, so lists without a table heading color every row. */
export async function expectRowsStandOut(rows: Locator) {
  expect(await rows.count()).toBeGreaterThan(0)
  expect(
    await rows.evaluateAll((items) =>
      items.map(
        (row) =>
          getComputedStyle(row).backgroundColor ===
          getComputedStyle(row.closest('.portfolio-panel')!).backgroundColor,
      ),
    ),
  ).not.toContain(true)
}
