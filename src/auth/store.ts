import {
  ApiError,
  freshCsrf,
  getApiJson,
  onUnauthorized,
  postApiJson,
} from '../api/client'
import { readAccount, type Account } from './contracts'

export type Session = {
  status: 'loading' | 'authenticated' | 'anonymous' | 'unavailable'
  account: Account | null
  expired: boolean
  busy: boolean
}
export function createAuthStore() {
  let state: Session = {
    status: 'loading',
    account: null,
    expired: false,
    busy: false,
  }
  let generation = 0
  let controller: AbortController | undefined
  let channel: BroadcastChannel | undefined
  const listeners = new Set<() => void>()
  const publish = (next: Session) => {
    state = next
    listeners.forEach((listener) => listener())
  }
  const begin = () => {
    controller?.abort()
    controller = new AbortController()
    return { version: ++generation, signal: controller.signal }
  }
  function expire() {
    begin()
    publish({ status: 'anonymous', account: null, expired: true, busy: false })
  }
  async function restore(background = false) {
    if (state.busy) return
    const { version, signal } = begin()
    const previouslySignedIn = state.account !== null || state.expired
    if (!background)
      publish({ status: 'loading', account: null, expired: false, busy: false })
    try {
      const account = readAccount(
        await getApiJson('/api/auth/me', signal, true),
      )
      if (version === generation)
        publish({
          status: 'authenticated',
          account,
          expired: false,
          busy: false,
        })
    } catch (error) {
      if (version !== generation) return
      const anonymous = error instanceof ApiError && error.status === 401
      publish({
        status: anonymous ? 'anonymous' : 'unavailable',
        account: null,
        expired: anonymous && previouslySignedIn,
        busy: false,
      })
    }
  }
  async function login(email: string, password: string) {
    if (state.busy) return
    const { version, signal } = begin()
    publish({ ...state, busy: true })
    try {
      const account = readAccount(
        await postApiJson(
          '/api/auth/login',
          { email: email.trim(), password },
          { signal, anonymous: true },
        ),
      )
      // The auth cookie is already issued. A failed refresh must not pretend login failed.
      // Every later mutation fetches its own token and fails closed if unavailable.
      await freshCsrf(signal).catch(() => undefined)
      if (version !== generation) return
      publish({ status: 'authenticated', account, expired: false, busy: false })
      channel?.postMessage('session-changed')
      return account
    } catch (error) {
      if (version === generation) publish({ ...state, busy: false })
      throw error
    }
  }
  async function logout() {
    if (state.busy) return
    const { version, signal } = begin()
    publish({ ...state, busy: true })
    try {
      await postApiJson('/api/auth/logout', undefined, {
        signal,
        anonymous: true,
      })
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) {
        if (version === generation) publish({ ...state, busy: false })
        throw error // Retain the session and allow retry; do not claim the cookie is gone.
      }
    }
    if (version === generation) {
      publish({
        status: 'anonymous',
        account: null,
        expired: false,
        busy: false,
      })
      channel?.postMessage('session-changed')
      return true
    }
  }
  // The server confirmed a change to the signed-in account. Its ID stays the same.
  function accountSaved(account: Account) {
    if (state.account?.id !== account.id) return
    begin() // An older session check must not bring back the previous name.
    publish({ ...state, account })
  }
  function start() {
    const unsubscribe = onUnauthorized(expire)
    const onFocus = () => {
      void restore(true)
    }
    window.addEventListener('focus', onFocus)
    // The message is only an invalidation hint, never trusted identity data.
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('ziapp.session')
      channel.onmessage = () => {
        void restore()
      }
    }
    void restore()
    return () => {
      begin()
      unsubscribe()
      window.removeEventListener('focus', onFocus)
      channel?.close()
      channel = undefined
    }
  }
  return {
    getSnapshot: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    start,
    restore,
    login,
    logout,
    accountSaved,
  }
}
export type AuthStore = ReturnType<typeof createAuthStore>
