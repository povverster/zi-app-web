import { fromApiLanguage, type ApiLanguage } from '../i18n/languages'
export type AccountRole = 'User' | 'SuperAdmin'
export type Account = {
  id: string
  email: string
  displayName: string
  role: AccountRole
  preferredLanguage: ApiLanguage
  isActive: true
}
export type NewAccount = {
  email: string
  displayName: string
  password: string
  role: AccountRole
  preferredLanguage: ApiLanguage
}
export function readAccount(value: unknown): Account {
  if (!value || typeof value !== 'object')
    throw new Error('Invalid account response.')
  const a = value as Partial<Account>
  if (
    typeof a.id !== 'string' ||
    !a.id ||
    typeof a.email !== 'string' ||
    typeof a.displayName !== 'string' ||
    !['User', 'SuperAdmin'].includes(a.role ?? '') ||
    !fromApiLanguage(a.preferredLanguage) ||
    a.isActive !== true
  )
    throw new Error('Invalid account response.')
  return a as Account
}
