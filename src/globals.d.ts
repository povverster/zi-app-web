import type { AppRelease } from './config/version'

declare global {
  /** Set by vite.config.ts when the app is built. */
  const __APP_RELEASE__: AppRelease
}
