import { ApiError } from './client'
import { readInstrument, tradingError, type Instrument } from './trading'

export type AssetPreview = {
  missing: { symbol: string; name: string | null }[]
  existing: Instrument[]
  unsupportedTickers: string[]
}
// The API and the public proxy both stop at 2 MB. Leave room for the form around the files.
export const maximumUploadBytes = 2 * 1024 * 1024 - 16 * 1024

export function readAssetPreview(raw: unknown): AssetPreview {
  const r = raw as AssetPreview | null
  if (
    !r ||
    !Array.isArray(r.missing) ||
    !r.missing.every(
      (row) =>
        row &&
        typeof row.symbol === 'string' &&
        row.symbol &&
        (row.name === null || typeof row.name === 'string'),
    ) ||
    !Array.isArray(r.existing) ||
    !Array.isArray(r.unsupportedTickers) ||
    !r.unsupportedTickers.every((ticker) => typeof ticker === 'string')
  )
    throw new Error('Invalid asset preview')
  return { ...r, existing: r.existing.map(readInstrument) }
}
export function readAddedAssets(raw: unknown): Instrument[] {
  const r = raw as { added: unknown[] } | null
  if (!r || !Array.isArray(r.added)) throw new Error('Invalid import result')
  return r.added.map(readInstrument)
}
export function assetImportError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 413) return 'ai.tooLarge'
    switch (error.code) {
      case 'UnsupportedFile':
        return 'ai.unsupportedFile'
      case 'InvalidInput':
        return error.subject ? 'ai.invalidAsset' : 'ai.invalid'
      case 'Duplicate':
        return error.subject ? 'ai.duplicateAsset' : 'ai.duplicate'
      case 'InvalidCsrfToken':
        return tradingError(error)
    }
    if (error.status === 401 || error.status === 403) return tradingError(error)
    if (error.status === 400) return 'ai.invalid'
  }
  return 'ai.failed'
}
