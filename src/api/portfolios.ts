import { ApiError } from './client'

export type Portfolio = {
  id: string
  name: string
  baseCurrencyCode: string
  isArchived: boolean
  createdAtUtc: string
}
export type PortfolioPage = {
  items: Portfolio[]
  page: number
  pageSize: number
  totalCount: number
}
export const portfoliosPath = '/api/portfolios'
export const pageSize = 20
// The API accepts GUIDs. Their contents have no ordering or ownership meaning here.
const guid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i
export const isPortfolioId = (id: string) => guid.test(id)
export function readPortfolio(value: unknown): Portfolio {
  const row = value as Partial<Portfolio> | null
  if (
    !row ||
    typeof row.id !== 'string' ||
    !isPortfolioId(row.id) ||
    typeof row.name !== 'string' ||
    !row.name.trim() ||
    typeof row.baseCurrencyCode !== 'string' ||
    !row.baseCurrencyCode ||
    typeof row.isArchived !== 'boolean' ||
    typeof row.createdAtUtc !== 'string' ||
    !Number.isFinite(Date.parse(row.createdAtUtc))
  )
    throw new Error('Invalid portfolio response')
  return row as Portfolio
}
export function readPortfolioPage(value: unknown): PortfolioPage {
  const result = value as Partial<PortfolioPage> | null
  if (
    !result ||
    !Array.isArray(result.items) ||
    typeof result.page !== 'number' ||
    !Number.isSafeInteger(result.page) ||
    result.page < 1 ||
    result.pageSize !== pageSize ||
    typeof result.totalCount !== 'number' ||
    !Number.isSafeInteger(result.totalCount) ||
    result.totalCount < 0
  )
    throw new Error('Invalid portfolio page')
  return {
    items: result.items.map(readPortfolio),
    page: result.page,
    pageSize,
    totalCount: result.totalCount,
  }
}
export function portfolioError(error: unknown, writing = false) {
  if (error instanceof ApiError) {
    if (error.code === 'InvalidCsrfToken') return 'auth.csrfError'
    switch (error.status) {
      case 401:
        return 'auth.expired'
      case 403:
        return 'auth.forbiddenBody'
      case 404:
        return 'pf.missing'
      case 409:
        return 'pf.duplicate'
      case 400:
        return writing ? 'pf.invalid' : 'pf.loadError'
    }
  }
  return writing ? 'pf.writeError' : 'pf.loadError'
}
