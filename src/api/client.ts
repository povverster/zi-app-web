export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code?: string,
    readonly rateBlockers?: unknown,
    readonly subject?: string,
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

type Options = {
  signal?: AbortSignal
  anonymous?: boolean
  timeout?: number
}
async function requestResponse(
  path: string,
  init: RequestInit,
  options: Options,
): Promise<Response> {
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
    AbortSignal.timeout(options.timeout ?? 15_000),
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
    const blockers =
      code === 'UnresolvedRates' &&
      problem &&
      typeof problem === 'object' &&
      'rateBlockers' in problem
        ? problem.rateBlockers
        : undefined
    // The file name or symbol a broker import error is about. Render it as text only.
    const subject =
      problem &&
      typeof problem === 'object' &&
      'subject' in problem &&
      typeof problem.subject === 'string'
        ? problem.subject
        : undefined
    throw new ApiError(
      response.status,
      csrf ? 'InvalidCsrfToken' : code,
      blockers,
      subject,
    )
  }
  return response
}

export async function getApiDownload(
  path: string,
  mediaType: string,
  signal: AbortSignal,
) {
  const response = await requestResponse(
    path,
    { headers: { Accept: mediaType } },
    { signal },
  )
  if (response.headers.get('content-type')?.split(';')[0] !== mediaType)
    throw new Error('Unexpected download type')
  return response.blob()
}

async function request<T>(
  path: string,
  init: RequestInit,
  options: Options,
): Promise<T> {
  const response = await requestResponse(path, init, options)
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
  const isForm = body instanceof FormData
  return request<T>(
    path,
    {
      method,
      headers: {
        // The browser sets the multipart boundary for an upload itself.
        ...(isForm ? {} : { 'Content-Type': 'application/json' }),
        'X-CSRF-TOKEN': token,
      },
      ...(body === undefined
        ? {}
        : { body: isForm ? body : JSON.stringify(body) }),
    },
    options,
  )
}
