/** Invented prices and amounts of a portfolio that never existed. */
const cents = (value: number) => value.toFixed(2)
const iso = (time: number) => new Date(time).toISOString().slice(0, 10)

export function invented({ days = 250, until = '2025-12-30' } = {}) {
  const dates: string[] = []
  for (let time = Date.parse(until); dates.length < days; time -= 864e5)
    if (![0, 6].includes(new Date(time).getUTCDay())) dates.unshift(iso(time))
  let [value, index, contributed] = [12000, 12000, 12000]
  const points = dates.map((date, i) => {
    if (i) {
      // The same waves every time.
      value *= 1.0007 + 0.009 * Math.sin(i * 1.7) + 0.004 * Math.sin(i / 11)
      index *= 1.0004 + 0.006 * Math.sin(i * 1.3) + 0.003 * Math.sin(i / 14)
      if (i % 60 === 0) {
        value += 1500
        index += 1500
        contributed += 1500
      }
    }
    return {
      date,
      valueUsd: cents(value),
      indexUsd: cents(index),
      contributedUsd: cents(contributed),
    }
  })
  const names = [
    ['DEMO', 'Invented Growth ETF', 31.4],
    [
      'LONGNAME',
      'Invented International Dividend Growth Equity Fund UCITS',
      22.6,
    ],
    ['AB', 'Invented Company', 14.2],
    ['SAMPLE', 'Sample Semiconductor Holdings', 11.9],
    ['TEST', 'Testing Brands Inc.', 8.3],
    ['ZZ', 'Invented Bonds ETF', 4.1],
  ] as const
  const assets = names.map(([symbol, name, share], i) => {
    const amount = (value * share) / 100
    const gain = amount * [0.21, 0.04, -0.118, 0.6, 0.02, -0.01][i]!
    return {
      symbol,
      name,
      quantity: '10',
      priceUsd: '100',
      valueUsd: cents(amount),
      costUsd: cents(amount - gain),
      gainUsd: cents(gain),
      gainPercent: cents((100 * gain) / (amount - gain)),
      sharePercent: cents(share),
    }
  })
  const last = points.at(-1)!
  return {
    knownThrough: last.date,
    withoutCash: [] as string[],
    missingPrices: [] as string[],
    unusualPrices: [] as string[],
    oldPrices: [] as { symbol: string; date: string }[],
    updating: false,
    points,
    summary: {
      from: dates[0]!,
      to: last.date,
      valueUsd: last.valueUsd,
      contributedUsd: last.contributedUsd,
      gainUsd: cents(value - contributed),
      gainPercent: cents((100 * (value - contributed)) / contributed),
      indexUsd: last.indexUsd,
      differenceUsd: cents(value - index),
    },
    now: {
      date: last.date,
      totalUsd: last.valueUsd,
      cashUsd: cents(value * 0.075),
      cashPercent: '7.5',
      assets,
      portfolios: [] as {
        id: string
        name: string
        valueUsd: string | null
        sharePercent: string | null
      }[],
    },
  }
}
