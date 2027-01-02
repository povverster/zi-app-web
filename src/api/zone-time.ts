const formats = Object.fromEntries(
  ['Europe/Kyiv', 'America/New_York'].map((timeZone) => [
    timeZone,
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }),
  ]),
)
// The offsets of summer and winter time in each zone.
const offsets = {
  'Europe/Kyiv': ['+03:00', '+02:00'],
  'America/New_York': ['-04:00', '-05:00'],
  UTC: ['Z'],
}
export type Zone = keyof typeof offsets
export const zones = Object.keys(offsets) as Zone[]

/** The moment in that zone as YYYY-MM-DD HH:mm. */
export function zoneTime(zone: Zone, moment: string | number) {
  const format = formats[zone]
  if (!format)
    return new Date(moment).toISOString().slice(0, 16).replace('T', ' ')
  const parts = Object.fromEntries(
    format
      .formatToParts(new Date(moment))
      .map(({ type, value }) => [type, value]),
  )
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`
}

/**
 * The timestamp of a day YYYY-MM-DD and a time HH:mm or HH:mm:ss in a zone, with the offset of its summer or winter
 * time. A day or time that does not exist there gives null. Any other offset, such as +01:00, is used as it is.
 */
export function zoneStart(zone: string, day: string, time: string) {
  if (
    !/^(19[7-9]|[2-9]\d\d)\d-\d{2}-\d{2}$/.test(day) ||
    !/^\d{2}:\d{2}(:\d{2})?$/.test(time)
  )
    return null
  const local = day + 'T' + time + (time.length === 5 ? ':00' : '')
  const known = zones.find((name) => name === zone)
  // As UTC the text has no gaps, so this finds days and times that exist nowhere.
  const plain = Date.parse(local + 'Z')
  if (
    Number.isNaN(plain) ||
    new Date(plain).toISOString().slice(0, 19) !== local
  )
    return null
  if (!known) return local + zone
  return (
    offsets[known]
      .map((offset) => local + offset)
      .find(
        (moment) => zoneTime(known, moment) === day + ' ' + time.slice(0, 5),
      ) ?? null
  )
}

/** The day, time and zone of a timestamp as it was recorded. An unknown zone keeps its offset. */
export function readMoment(moment: string) {
  const [, day, time, offset] =
    /^(.{10})T(\d{2}:\d{2}:\d{2})(?:\.\d+)?(.+)$/.exec(moment) ?? []
  if (!day || !time || !offset) return null
  return {
    day,
    time: time.replace(/:00$/, ''),
    zone:
      offset === '+00:00'
        ? 'UTC'
        : (zones.find(
            (zone) => zoneStart(zone, day, time) === day + 'T' + time + offset,
          ) ?? offset),
  }
}
