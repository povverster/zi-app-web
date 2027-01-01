import { fromApiLanguage, type ApiLanguage } from '../i18n/languages'
import { readPersonalization, type Personalization } from '../theme/theme'
export type AccountRole = 'User' | 'SuperAdmin'
export type Account = {
  id: string
  email: string
  displayName: string
  role: AccountRole
  preferredLanguage: ApiLanguage
  personalization: Personalization
  isActive: true
}
export type NewAccount = {
  email: string
  displayName: string
  password: string
  role: AccountRole
  preferredLanguage: ApiLanguage
}
export type ManagedAccount = Omit<Account, 'isActive' | 'personalization'> & {
  isActive: boolean
  createdAtUtc: string
}
export type ManagedAccountPage = { items: ManagedAccount[]; totalCount: number }
export function readManagedAccount(value: unknown): ManagedAccount {
  const a = value as Partial<ManagedAccount> | null
  if (
    typeof a?.isActive !== 'boolean' ||
    typeof a.createdAtUtc !== 'string' ||
    !Number.isFinite(Date.parse(a.createdAtUtc))
  )
    throw new Error('Invalid account response.')
  readAccount({ ...a, isActive: true })
  return a as ManagedAccount
}
export function readManagedAccountPage(value: unknown): ManagedAccountPage {
  const page = value as Partial<ManagedAccountPage> | null
  if (
    !Array.isArray(page?.items) ||
    typeof page.totalCount !== 'number' ||
    !Number.isSafeInteger(page.totalCount) ||
    page.totalCount < 0
  )
    throw new Error('Invalid account page.')
  return {
    items: page.items.map(readManagedAccount),
    totalCount: page.totalCount,
  }
}
// Same rules as the API, which has the final say.
export const isStrongPassword = (password: string) =>
  password.length >= 12 &&
  [/[A-Z]/, /[a-z]/, /[0-9]/, /[^a-zA-Z0-9]/].every((rule) =>
    rule.test(password),
  )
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
  return {
    ...(a as Account),
    personalization: readPersonalization(a.personalization),
  }
}
