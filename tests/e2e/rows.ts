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
