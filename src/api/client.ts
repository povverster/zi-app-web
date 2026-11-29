export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super('The API request failed.')
    this.name = 'ApiError'
  }
}

const unauthorizedListeners = new Set<() => void>()
export function onUnauthorized(listener: () => void) {
  unauthorizedListeners.add(listener)
  return () => {
    unauthorizedListeners.delete(listener)
  }
}

type Options = { signal?: AbortSignal; anonymous?: boolean }
async function request<T>(
  path: string,
  init: RequestInit,
  options: Options,
): Promise<T> {
  if (
    !path.startsWith('/api/') ||
    /[\\#\r\n\t]/.test(path) ||
    path
      .split('?')[0]!
      .split('/')
      .some((part) => {
        try {
          return ['.', '..'].includes(decodeURIComponent(part))
        } catch {
          return true
        }
      })
  )
    throw new Error('Use a same-origin /api/ path.')
  const signal = AbortSignal.any([
    AbortSignal.timeout(15_000),
    ...(options.signal ? [options.signal] : []),
  ])
  const response = await fetch(path, {
    ...init,
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    signal,
    headers: { Accept: 'application/json', ...init.headers },
  })
  if (!response.ok) {
    if (response.status === 401 && !options.anonymous && !signal.aborted)
      unauthorizedListeners.forEach((listener) => listener())
    const problem: unknown = await response.json().catch(() => null)
    const code =
      problem &&
      typeof problem === 'object' &&
      'code' in problem &&
      typeof problem.code === 'string'
        ? problem.code
        : undefined
    // Map only the known antiforgery contract, never render raw server diagnostics.
    const csrf =
      problem &&
      typeof problem === 'object' &&
      'title' in problem &&
      problem.title === 'The security token is invalid.'
    throw new ApiError(response.status, csrf ? 'InvalidCsrfToken' : code)
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export function getApiJson<T>(
  path: string,
  signal?: AbortSignal,
  anonymous = false,
) {
  return request<T>(path, {}, { signal, anonymous })
}

export async function freshCsrf(signal?: AbortSignal) {
  const result = await getApiJson<{ token: string }>(
    '/api/auth/csrf',
    signal,
    true,
  )
  if (typeof result.token !== 'string' || !result.token)
    throw new Error('Invalid security response.')
  return result.token
}

export function postApiJson<T>(
  path: string,
  body?: unknown,
  options: Options = {},
) {
  return writeApiJson<T>('POST', path, body, options)
}

export async function writeApiJson<T>(
  method: 'POST' | 'PUT',
  path: string,
  body?: unknown,
  options: Options = {},
): Promise<T> {
  // Fetch for every mutation: no stale identity-bound tokens or persistent token storage.
  const token = await freshCsrf(options.signal)
  return request<T>(
    path,
    {
      method,
      headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': token },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    },
    options,
  )
}
