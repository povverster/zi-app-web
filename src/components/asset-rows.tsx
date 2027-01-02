import type { ReactNode } from 'react'
import { Link } from 'react-router'

interface Asset {
  id: string
  symbol: string
  name: string
}

/** Assets with the symbol and the name in their own columns. Lists with a choice or a button use .asset-list directly. */
export function AssetRows<T extends Asset>({
  rows,
  to,
  note,
}: {
  rows: T[]
  to?: (row: T) => string
  note?: (row: T) => ReactNode
}) {
  return (
    <ul className="asset-list asset-rows">
      {rows.map((row) => {
        const text = (
          <>
            <strong>{row.symbol}</strong> <span>{row.name}</span>
          </>
        )
        const extra = note?.(row)
        return (
          <li key={row.id}>
            {to ? <Link to={to(row)}>{text}</Link> : text}
            {extra && <small>{extra}</small>}
          </li>
        )
      })}
    </ul>
  )
}
