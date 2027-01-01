import { isPortfolioId } from './portfolios'

export function invalid(): never {
  throw new Error('Invalid ledger response')
}
export function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid()
  return value as Record<string, unknown>
}
export function text(v: unknown) {
  return typeof v === 'string' && v.length > 0 ? v : invalid()
}
export function id(v: unknown) {
  return typeof v === 'string' && isPortfolioId(v) ? v : invalid()
}
export function optional(v: unknown) {
  return v === null ? null : text(v)
}
export function optionalId(v: unknown) {
  return v === null ? null : id(v)
}
export function amount(v: unknown) {
  return typeof v === 'string' && /^-?\d+(?:\.\d{1,28})?$/.test(v)
    ? v
    : invalid()
}
export function day(v: unknown) {
  return typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) ? v : invalid()
}
export function year(v: unknown) {
  return Number.isInteger(v) && (v as number) > 0 ? (v as number) : invalid()
}
export function list<T>(v: unknown, parse: (v: unknown) => T) {
  return Array.isArray(v) ? v.map(parse) : invalid()
}
export function amounts<K extends string>(
  r: Record<string, unknown>,
  keys: readonly K[],
): Record<K, string> {
  return Object.fromEntries(keys.map((k) => [k, amount(r[k])])) as Record<
    K,
    string
  >
}
