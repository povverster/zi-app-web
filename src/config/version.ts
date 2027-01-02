export interface AppRelease {
  version: string
  /** The day of the release as YYYY-MM-DD. Empty in a local build. */
  date: string
}

/** The version comes from package.json. The image build adds the day. */
export function appRelease(version: string, date = ''): AppRelease {
  if (!/^\d+\.\d+\.\d+$/.test(version))
    throw new Error('package.json needs a version such as 1.2.3.')
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date))
    throw new Error('APP_DATE needs the form YYYY-MM-DD.')
  return { version, date }
}
