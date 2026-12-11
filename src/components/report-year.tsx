import { useTranslation } from 'react-i18next'
export function ReportYear({
  year,
  onChange,
}: {
  year: number
  onChange: (year: number) => void
}) {
  const { t } = useTranslation(),
    now = new Date().getUTCFullYear()
  const validYear = Number.isInteger(year) && year >= 2000 && year <= now
  return (
    <label className="field">
      <span>{t('rp.year')}</span>
      <select
        value={validYear ? year : ''}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        {!validYear && <option value="">—</option>}
        {Array.from({ length: now - 1999 }, (_, i) => (
          <option key={now - i} value={now - i}>
            {now - i}
          </option>
        ))}
      </select>
    </label>
  )
}
