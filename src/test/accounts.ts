import type { Account } from '../auth/contracts'
import { defaultLook } from '../theme/theme'
export const testAccount: Account = {
  id: '019a0000-0000-7000-8000-000000000001',
  email: 'user@example.test',
  displayName: 'Test Investor',
  role: 'User',
  preferredLanguage: 'English',
  personalization: defaultLook,
  isActive: true,
}
export const testAdmin: Account = {
  ...testAccount,
  role: 'SuperAdmin',
  displayName: 'Test Administrator',
}
