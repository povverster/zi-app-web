import { createContext, useContext, useSyncExternalStore } from 'react'
import type { AuthStore } from './store'
export const AuthContext = createContext<AuthStore | null>(null)
export function useAuth() {
  const store = useContext(AuthContext)
  if (!store) throw new Error('AuthProvider is required.')
  return { ...useSyncExternalStore(store.subscribe, store.getSnapshot), store }
}
