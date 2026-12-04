import { useTranslation } from 'react-i18next'
import { displayDecimal } from '../api/trading'
import type { GainTotals } from '../api/holdings'

type MoneyRow = [labelKey: string, usd: string, uah: string]
export function MoneyTable({
  caption,
  rows,
}: {
  caption: string
  rows: MoneyRow[]
}) {
  const { t, i18n } = useTranslation()
  return (
    <table className="ledger-money">
      <caption>{t(caption)}</caption>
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
            <td>{displayDecimal(usd, i18n.resolvedLanguage)}</td>
            <td>{displayDecimal(uah, i18n.resolvedLanguage)}</td>
          </tr>
        ))}
      </tbody>
    </table>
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
