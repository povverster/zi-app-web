const newYork = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

/** The moment in New York as YYYY-MM-DD HH:mm. */
export function newYorkTime(moment: string | number) {
  const parts = Object.fromEntries(
    newYork
      .formatToParts(new Date(moment))
      .map(({ type, value }) => [type, value]),
  )
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`
}

/**
 * US splits take effect before the market opens. The day YYYY-MM-DD therefore starts at midnight in New York,
 * with the UTC offset of its summer or winter time. An impossible day gives null.
 */
export function splitStart(day: string) {
  if (!/^(19[7-9]|[2-9]\d\d)\d-\d{2}-\d{2}$/.test(day)) return null
  return (
    ['-04:00', '-05:00']
      .map((offset) => day + 'T00:00:00' + offset)
      .find(
        (start) =>
          !Number.isNaN(Date.parse(start)) &&
          newYorkTime(start) === day + ' 00:00',
      ) ?? null
  )
}

const closedHours = 8 * 60 * 60 * 1000

/**
 * The first day with the new price. Older records can have any time: after 16:00 in New York, when the market
 * closes, the split counts from the next day.
 */
export const splitDay = (effectiveAtUtc: string) =>
  newYorkTime(Date.parse(effectiveAtUtc) + closedHours).slice(0, 10)
