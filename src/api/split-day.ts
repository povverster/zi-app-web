import { zoneStart, zoneTime } from './zone-time'

const newYork = 'America/New_York'

/** The moment in New York as YYYY-MM-DD HH:mm. */
export const newYorkTime = (moment: string | number) =>
  zoneTime(newYork, moment)

/** US splits take effect before the market opens, so the day starts at midnight in New York. */
export const splitStart = (day: string) => zoneStart(newYork, day, '00:00')

const closedHours = 8 * 60 * 60 * 1000

/**
 * The first day with the new price. Older records can have any time: after 16:00 in New York, when the market
 * closes, the split counts from the next day.
 */
export const splitDay = (effectiveAtUtc: string) =>
  newYorkTime(Date.parse(effectiveAtUtc) + closedHours).slice(0, 10)
