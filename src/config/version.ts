export interface AppRelease {
  version: string
  /** The day of the release as YYYY-MM-DD. Empty in a local build. */
  date: string
}

/**
 * The first two numbers come from package.json. GitHub's build number is the third, so every release has a higher version.
 */
export function appRelease(
  packageVersion: string,
  build = '',
  date = '',
): AppRelease {
  const base = /^(\d+\.\d+)\.\d+$/.exec(packageVersion)?.[1]
  if (!base) throw new Error('package.json needs a version such as 1.0.0.')
  if (!build && !date) return { version: base + '-dev', date: '' }
  if (!/^[1-9]\d*$/.test(build) || !/^\d{4}-\d{2}-\d{2}$/.test(date))
    throw new Error(
      'A release needs APP_BUILD as a number and APP_DATE as YYYY-MM-DD.',
    )
  return { version: base + '.' + build, date }
}
