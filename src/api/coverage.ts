const day = 86_400_000

/**
 * How many days before the end of a period can have operations the app does not know.
 * The broker's file is complete only up to the day before its export, so today never counts.
 * Every value is a date such as 2025-12-31.
 */
export function unknownDays(
  through: string,
  end: string,
  today = new Date().toISOString().slice(0, 10),
) {
  const last = Math.min(Date.parse(end), Date.parse(today) - day)
  return Math.max(0, (last - Date.parse(through)) / day)
}

/** People import about once a month. Only a longer gap needs a warning. */
export const gapClass = (days: number) =>
  days > 31 ? 'perf-warning' : 'perf-note'
