import type { ReactNode } from 'react'
import type { ImportedMovement } from '../api/cash-import'
import { useCashText } from './use-cash-text'

export function CashMovements({
  rows,
  action,
}: {
  rows: ImportedMovement[]
  action?: (index: number) => ReactNode
}) {
  const { t, usd, date, kind, deducted } = useCashText()
  return (
    <ul className="trade-list">
      {rows.map((row, index) => (
        <li key={index}>
          <strong>
            {row.symbol && row.symbol + ' · '}
            {kind(row)} · {usd(row.amountUsd)}
          </strong>
          <span>
            {[
              date(row.effectiveAtUtc),
              deducted(row),
              row.brokerOperationIds &&
                t('ti.number', {
                  number: row.brokerOperationIds.replaceAll(' ', ', '),
                }),
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
          {action?.(index)}
        </li>
      ))}
    </ul>
  )
}
