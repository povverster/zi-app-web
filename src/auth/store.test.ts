import { describe, expect, it, vi } from 'vitest'
import { createAuthStore } from './store'
import { ApiError, getApiJson, postApiJson } from '../api/client'
import { testAccount } from '../test/accounts'

describe('session lifecycle and CSRF', () => {
  it('restores the server account without storing credentials or identity', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(testAccount)),
    )
    const store = createAuthStore()
    await store.restore()
    expect(store.getSnapshot()).toMatchObject({
      status: 'authenticated',
      account: testAccount,
    })
    expect(localStorage.length).toBe(0)
  })
  it.each([401, 500])(
    'distinguishes unauthorized from unavailable (%s)',
    async (status) => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response(null, { status })),
      )
      const store = createAuthStore()
      await store.restore()
      expect(store.getSnapshot().status).toBe(
        status === 401 ? 'anonymous' : 'unavailable',
      )
    },
  )
  it('rejects inactive and malformed successful account responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ ...testAccount, isActive: false })),
    )
    const store = createAuthStore()
    await store.restore()
    expect(store.getSnapshot().account).toBeNull()
    expect(store.getSnapshot().status).toBe('unavailable')
  })
  it('fetches CSRF before login and refreshes it after login; never trims the password', async () => {
    const fetcher = vi.fn(async (path: string) =>
      Response.json(
        path.endsWith('/csrf') ? { token: 'memory-only' } : testAccount,
      ),
    )
    vi.stubGlobal('fetch', fetcher)
    const store = createAuthStore()
    await store.login(' user@example.test ', ' Password!123 ')
    expect(fetcher.mock.calls.map(([path]) => path)).toEqual([
      '/api/auth/csrf',
      '/api/auth/login',
      '/api/auth/csrf',
    ])
    expect(fetcher).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        body: JSON.stringify({
          email: 'user@example.test',
          password: ' Password!123 ',
        }),
        headers: expect.objectContaining({ 'X-CSRF-TOKEN': 'memory-only' }),
        credentials: 'same-origin',
      }),
    )
    expect(store.getSnapshot().status).toBe('authenticated')
    expect(localStorage.length).toBe(0)
  })
  it('retains issued session when the post-login token refresh fails', async () => {
    let tokens = 0
    vi.stubGlobal(
      'fetch',
      vi.fn(async (path: string) => {
        if (path.endsWith('/csrf'))
          return ++tokens === 1
            ? Response.json({ token: 'before' })
            : new Response(null, { status: 503 })
        return Response.json(testAccount)
      }),
    )
    const store = createAuthStore()
    await store.login('user@example.test', 'Password!123')
    expect(store.getSnapshot().status).toBe('authenticated')
  })
  it('does not replay failed mutations or send them without CSRF', async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 503 }))
    vi.stubGlobal('fetch', fetcher)
    await expect(postApiJson('/api/admin/accounts', {})).rejects.toBeInstanceOf(
      ApiError,
    )
    expect(fetcher).toHaveBeenCalledTimes(1)
    fetcher.mockImplementation(async (path?: string) =>
      path?.endsWith('/csrf')
        ? Response.json({ token: 'fresh' })
        : new Response(null, { status: 500 }),
    )
    fetcher.mockClear()
    await expect(postApiJson('/api/admin/accounts', {})).rejects.toBeInstanceOf(
      ApiError,
    )
    expect(fetcher).toHaveBeenCalledTimes(2)
  })
  it('retains the account on failed logout and clears it on confirmed logout', async () => {
    let fail = true
    vi.stubGlobal(
      'fetch',
      vi.fn(async (path: string) => {
        if (path.endsWith('/csrf')) return Response.json({ token: 'fresh' })
        if (path.endsWith('/logout'))
          return new Response(null, { status: fail ? 503 : 204 })
        return Response.json(testAccount)
      }),
    )
    const store = createAuthStore()
    await store.restore()
    await expect(store.logout()).rejects.toBeInstanceOf(ApiError)
    expect(store.getSnapshot()).toMatchObject({
      account: testAccount,
      busy: false,
    })
    fail = false
    await store.logout()
    expect(store.getSnapshot()).toMatchObject({
      status: 'anonymous',
      account: null,
    })
  })
  it('expires the session on protected 401, but not 403', async () => {
    let status = 403
    vi.stubGlobal(
      'fetch',
      vi.fn(async (path: string) =>
        path.endsWith('/me')
          ? Response.json(testAccount)
          : new Response(null, { status }),
      ),
    )
    const store = createAuthStore()
    const stop = store.start()
    try {
      await vi.waitFor(() =>
        expect(store.getSnapshot().status).toBe('authenticated'),
      )
      await expect(getApiJson('/api/private')).rejects.toMatchObject({
        status: 403,
      })
      expect(store.getSnapshot().account).toEqual(testAccount)
      status = 401
      await expect(getApiJson('/api/private')).rejects.toMatchObject({
        status: 401,
      })
      expect(store.getSnapshot()).toMatchObject({
        account: null,
        expired: true,
      })
    } finally {
      stop()
    }
  })
  it('ignores a stale restore after a newer confirmed logout', async () => {
    let finish: ((value: Response) => void) | undefined
    vi.stubGlobal(
      'fetch',
      vi.fn(async (path: string) => {
        if (path.endsWith('/me'))
          return new Promise<Response>((resolve) => {
            finish = resolve
          })
        if (path.endsWith('/csrf')) return Response.json({ token: 'fresh' })
        return new Response(null, { status: 204 })
      }),
    )
    const store = createAuthStore()
    const stale = store.restore()
    await store.logout()
    finish?.(Response.json(testAccount))
    await stale
    expect(store.getSnapshot().account).toBeNull()
  })
})
