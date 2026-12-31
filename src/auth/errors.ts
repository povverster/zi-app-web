import { ApiError } from '../api/client'
const accountErrors: Record<string, string> = {
  EmailTaken: 'acct.emailTaken',
  WrongPassword: 'acct.wrongPassword',
  TooManyAttempts: 'acct.tooMany',
  InvalidPassword: 'accounts.passwordRules',
  OwnAccount: 'acct.own',
  NameMismatch: 'acct.nameMismatch',
}
export function accountErrorKey(error: unknown) {
  if (error instanceof ApiError) {
    const known = accountErrors[error.code ?? '']
    if (known) return known
    if (error.status === 404) return 'acct.missing'
    if (error.status === 400 && error.code !== 'InvalidCsrfToken')
      return 'acct.invalid'
  }
  return authErrorKey(error)
}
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
