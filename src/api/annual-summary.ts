import { ApiError, getApiJson } from './client'
import {
  amount,
  id,
  invalid,
  list,
  optional,
  record,
  text,
} from './ledger-values'
import { totals } from './holdings'
import { pageSize, readPortfolioPage } from './portfolios'
import { readDraft, reportError } from './reports'
import { pageOf, validAmount } from './trading'

export const annualPath = '/api/annual-summaries'
export const summaryYear = 2025
export const inventoryPath = (page: number) =>
  '/api/portfolios?includeArchived=true&page=' + page + '&pageSize=' + pageSize
export async function readInventory(raw: unknown, signal: AbortSignal) {
  const first = readPortfolioPage(raw)
  if (first.page !== 1 || first.totalCount > 1000) invalid()
  const rows = [...first.items]
  for (let page = 2; (page - 1) * pageSize < first.totalCount; page++) {
    const next = readPortfolioPage(
      await getApiJson(inventoryPath(page), signal),
    )
    if (next.page !== page || next.totalCount !== first.totalCount) invalid()
    rows.push(...next.items)
  }
  if (
    rows.length !== first.totalCount ||
    new Set(rows.map((p) => p.id)).size !== rows.length
  )
    invalid()
  return rows
}

export const coverageStates = ['Unknown', 'None', 'Provided'] as const
export type Coverage = (typeof coverageStates)[number]
function coverage(v: unknown): Coverage {
  if (v !== 'Unknown' && v !== 'None' && v !== 'Provided') invalid()
  return v
}
export type Selection = {
  portfolioId: string
  reportId: string
  brokerAccountReference: string | null
}
export type External = {
  reference: string
  description: string
  coverage: string
  profitUah: string
  evidenceReference: string
}
export type Claim = {
  originYear: number
  amountUah: string
  previouslyUsedUah: string
  evidenceReference: string
}
function flag(v: unknown) {
  return typeof v === 'boolean' ? v : invalid()
}
function portfolio(v: unknown) {
  const r = record(v)
  return { id: id(r.id), name: text(r.name), isArchived: flag(r.isArchived) }
}
function header(v: unknown) {
  const r = record(v)
  if (
    r.status !== 'Draft' ||
    r.isTaxReady !== false ||
    r.taxYear !== summaryYear
  )
    invalid()
  return { id: id(r.id), createdAtUtc: text(r.createdAtUtc) }
}
export const summaryPage = pageOf(header)
function external(v: unknown): External {
  const r = record(v)
  return {
    reference: text(r.reference),
    description: text(r.description),
    coverage: text(r.coverage),
    profitUah: amount(r.profitUah),
    evidenceReference: text(r.evidenceReference),
  }
}
function claim(v: unknown): Claim {
  const r = record(v)
  if (
    typeof r.originYear !== 'number' ||
    !Number.isInteger(r.originYear) ||
    r.originYear < 2000 ||
    r.originYear >= summaryYear
  )
    invalid()
  return {
    originYear: r.originYear,
    amountUah: amount(r.amountUah),
    previouslyUsedUah: amount(r.previouslyUsedUah),
    evidenceReference: text(r.evidenceReference),
  }
}

export function readSummary(v: unknown) {
  const r = record(v),
    h = header(r),
    inputs = record(r.inputs)
  if (
    r.schemaVersion !== 'ziapp-annual-preparation-v1' ||
    inputs.taxYear !== summaryYear ||
    inputs.portfolioCoverageConfirmed !== true ||
    inputs.noOverlapConfirmed !== true
  )
    invalid()
  const selections = list(inputs.reports, (v) => {
    const s = record(v)
    return {
      portfolioId: id(s.portfolioId),
      reportId: id(s.reportId),
      brokerAccountReference: optional(s.brokerAccountReference),
    }
  })
  const inventory = list(r.portfolioInventory, portfolio),
    omitted = list(r.omittedPortfolioIds, id)
  const sources = list(r.sourceReports, (v) => {
    const s = record(v),
      draft = readDraft(s.report)
    const selected = selections.find(
      (x) => x.portfolioId === draft.portfolioId && x.reportId === draft.id,
    )
    if (!selected || draft.taxYear !== summaryYear) invalid()
    return {
      draft,
      hash: text(s.snapshotSha256),
      alias: selected.brokerAccountReference,
    }
  })
  const outside = coverage(inputs.externalCoverage),
    prior = coverage(inputs.priorLossCoverage)
  const investments = list(inputs.externalInvestments, external),
    claims = list(inputs.priorLossClaims, claim)
  const externalSubtotal =
    r.externalProfitSubtotalUah === null
      ? null
      : amount(r.externalProfitSubtotalUah)
  const selectedIds = new Set(sources.map((s) => s.draft.portfolioId))
  const inventoryIds = new Set(inventory.map((p) => p.id))
  const omittedIds = new Set(omitted)
  if (
    selections.length !== sources.length ||
    selectedIds.size !== sources.length ||
    inventoryIds.size !== inventory.length ||
    omittedIds.size !== omitted.length ||
    inventory.length !== sources.length + omitted.length ||
    inventory.some((p) => selectedIds.has(p.id) === omittedIds.has(p.id)) ||
    (externalSubtotal === null) !== (outside === 'Unknown') ||
    (outside === 'None' && externalSubtotal !== '0') ||
    (outside === 'Provided') !== Boolean(investments.length) ||
    (prior === 'Provided') !== Boolean(claims.length)
  )
    invalid()
  return {
    ...h,
    inventory,
    omitted,
    sources,
    outside,
    prior,
    investments,
    claims,
    externalSubtotal,
    subtotal: totals(r.selectedReportsSubtotal),
    issues: list(r.reviewIssues, text),
  }
}
export type Summary = ReturnType<typeof readSummary>
export function readAnnualStatus(v: unknown) {
  const r = record(v)
  if (
    (r.status !== 'Current' && r.status !== 'ReviewRequired') ||
    r.isTaxReady !== false
  )
    invalid()
  return {
    id: id(r.id),
    status: r.status,
    inventoryChanged: flag(r.portfolioInventoryChanged),
    inventory: list(r.currentPortfolioInventory, portfolio),
    sources: list(r.sources, (v) => {
      const s = record(v),
        status = text(s.status)
      if (
        ![
          'Current',
          'InputsChanged',
          'CurrentInputsInvalid',
          'SourceInvalid',
          'SourceUnavailableOrChanged',
        ].includes(status)
      )
        invalid()
      return {
        portfolioId: id(s.portfolioId),
        reportId: id(s.reportId),
        status,
        currentVersion: flag(s.usesCurrentCalculationVersion),
      }
    }),
  }
}

export function annualError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 413) return 'an.TooLarge'
    if (error.status === 404) return 'an.missing'
    if (
      error.code &&
      [
        'InvalidInput',
        'InvalidSource',
        'LegacySnapshotUnavailable',
        'IncompatiblePolicies',
        'KnownOverlap',
        'TooLarge',
        'ArithmeticNotRepresentable',
        'InvalidSnapshot',
      ].includes(error.code)
    )
      return 'an.' + error.code
  }
  return reportError(error)
}
export function validAnnualAmount(value: string, signed = false) {
  return validAmount(
    signed && value.startsWith('-') ? value.slice(1) : value,
    true,
  )
}
function scaled(value: string) {
  const [whole, fraction = ''] = value.split('.')
  return BigInt(whole! + fraction.padEnd(12, '0'))
}
export function validClaim(claim: Claim) {
  return (
    Number.isInteger(claim.originYear) &&
    claim.originYear >= 2000 &&
    claim.originYear < summaryYear &&
    validAnnualAmount(claim.amountUah) &&
    validAnnualAmount(claim.previouslyUsedUah) &&
    scaled(claim.previouslyUsedUah) <= scaled(claim.amountUah) &&
    Boolean(claim.evidenceReference.trim())
  )
}
