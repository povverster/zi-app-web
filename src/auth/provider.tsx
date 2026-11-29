import { useEffect, useState, type ReactNode } from 'react'
import { AuthContext } from './context'
import { createAuthStore, type AuthStore } from './store'
export function AuthProvider({
  children,
  store: supplied,
}: {
  children: ReactNode
  store?: AuthStore
}) {
  const [store] = useState(() => supplied ?? createAuthStore())
  useEffect(() => store.start(), [store])
  return <AuthContext.Provider value={store}>{children}</AuthContext.Provider>
}
