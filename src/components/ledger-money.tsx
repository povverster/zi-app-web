import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { GainTotals } from '../api/holdings'
import { useAmounts } from './amounts'

// Keep amounts on one line, also exact ones. Only add a keyboard stop if
// there are offscreen columns, including after zoom or a language change.
export function AmountTable({
  caption,
  children,
  tax = false,
}: {
  caption: string
  children: ReactNode
  tax?: boolean
}) {
  const { t } = useTranslation()
  const hint = useId()
  const container = useRef<HTMLDivElement>(null)
  const [scrollable, setScrollable] = useState(false)
  useEffect(() => {
    const area = container.current!
    const update = () => setScrollable(area.scrollWidth > area.clientWidth)
    update()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(area)
    observer.observe(area.querySelector('table')!)
    return () => observer.disconnect()
  }, [])
  return (
    <>
      {scrollable && (
        <p className="form-help" id={hint}>
          {t('common.scrollTable')}
        </p>
      )}
      <div
        ref={container}
        aria-describedby={scrollable ? hint : undefined}
        className="ledger-scroll"
        role={scrollable ? 'region' : undefined}
        aria-label={scrollable ? caption : undefined}
        tabIndex={scrollable ? 0 : undefined}
      >
        <table className={tax ? 'ledger-money tax-amounts' : 'ledger-money'}>
          <caption>{caption}</caption>
          {children}
        </table>
      </div>
    </>
  )
}
type MoneyRow = [labelKey: string, usd: string, uah: string]
export function MoneyTable({
  caption,
  rows,
}: {
  caption: string
  rows: MoneyRow[]
}) {
  const { t } = useTranslation()
  const { money } = useAmounts()
  return (
    <AmountTable caption={t(caption)}>
      <thead>
        <tr>
          <th scope="col">{t('hs.amount')}</th>
          <th scope="col">USD</th>
          <th scope="col">UAH</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, usd, uah]) => (
          <tr key={label}>
            <th scope="row">{t(label)}</th>
            <td>{money(usd)}</td>
            <td>{money(uah)}</td>
          </tr>
        ))}
      </tbody>
    </AmountTable>
  )
}
export function Totals({
  caption,
  value,
}: {
  caption: string
  value: GainTotals
}) {
  return (
    <MoneyTable
      caption={caption}
      rows={[
        ['hs.gross', value.grossDifferenceUsd, value.grossDifferenceUah],
        ['hs.expenses', value.expensesUsd, value.expensesUah],
        ['hs.profit', value.profitUsd, value.profitUah],
      ]}
    />
  )
}
