/** The answer about the value of a portfolio without trades and money. */
export const noValue = {
  knownThrough: null,
  withoutCash: [],
  missingPrices: [],
  unusualPrices: [],
  oldPrices: [],
  updating: false,
  periods: [],
  points: [],
  summary: null,
  now: {
    date: null,
    totalUsd: '0',
    cashUsd: null,
    cashPercent: null,
    assets: [],
    portfolios: [],
  },
}
