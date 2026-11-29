import { ApiError } from '../api/client'
export function authErrorKey(error: unknown, login = false) {
  if (!(error instanceof ApiError)) return 'auth.network'
  if (error.code === 'InvalidCsrfToken') return 'auth.csrfError'
  if (error.status === 401) return login ? 'auth.invalidLogin' : 'auth.expired'
  if (error.status === 403) return 'auth.forbiddenBody'
  if (error.status === 400 || error.status === 409)
    return login ? 'auth.invalidLogin' : 'accounts.rejected'
  if (error.status === 429) return 'auth.rateLimited'
  return 'auth.network'
}
