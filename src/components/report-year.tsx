import { useTranslation } from 'react-i18next'
export function ReportYear({
  year,
  years,
  onChange,
}: {
  year: number
  /** The years with records, newest first. */
  years: number[]
  onChange: (year: number) => void
}) {
  const { t } = useTranslation()
  const validYear =
    Number.isInteger(year) &&
    year >= 2000 &&
    year <= new Date().getUTCFullYear()
  // An address can have another year.
  const shown =
    validYear && !years.includes(year)
      ? [...years, year].sort((a, b) => b - a)
      : years
  return (
    <label className="field">
      <span>{t('rp.year')}</span>
      <select
        value={validYear ? year : ''}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        {!validYear && <option value="">—</option>}
        {shown.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
    </label>
  )
}
