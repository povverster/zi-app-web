/** Round steps such as 500 or 2,000 between the grid lines. Only for the picture, never for an amount in a text. */
export function chartScale(values: number[]) {
  const low = Math.min(...values)
  const high = Math.max(...values)
  const rough = (high - low || Math.abs(high) / 10 || 1) / 4
  const power = 10 ** Math.floor(Math.log10(rough))
  const step =
    [1, 2, 2.5, 5].map((n) => n * power).find((n) => n >= rough) ?? 10 * power
  const first = Math.floor(low / step)
  const last = Math.max(Math.ceil(high / step), first + 1)
  const ticks = Array.from(
    { length: last - first + 1 },
    (_, i) => (first + i) * step,
  )
  const [min, max] = [ticks[0]!, ticks.at(-1)!]
  return {
    ticks,
    /** The distance from the top in percent. */
    top: (value: number) => (100 * (max - value)) / (max - min),
  }
}

export type ChartScale = ReturnType<typeof chartScale>

/** The distance from the left in percent: days go from edge to edge, bars stand in the middle of their parts. */
export const chartPlace = (index: number, count: number, bars = false) =>
  bars
    ? (100 * (index + 0.5)) / count
    : count > 1
      ? (100 * index) / (count - 1)
      : 50

/** Up to five places with the same distance, always with the first and the last one. */
export function chartStops(count: number) {
  const parts = Math.min(4, count - 1)
  return parts < 1
    ? [0]
    : Array.from({ length: parts + 1 }, (_, i) =>
        Math.round((i * (count - 1)) / parts),
      )
}
