import { useContext, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { AmountsContext } from './amounts'

// The choice stays on while the app is open, so it covers all reports.
export function AmountsProvider({ children }: { children: ReactNode }) {
  const [exact, setExact] = useState(false)
  return <AmountsContext value={{ exact, setExact }}>{children}</AmountsContext>
}
export function ExactAmounts() {
  const { t } = useTranslation()
  const { exact, setExact } = useContext(AmountsContext)
  return (
    <label className="view-option">
      <input
        type="checkbox"
        checked={exact}
        onChange={({ target }) => setExact(target.checked)}
      />{' '}
      {t('common.exact')}
    </label>
  )
}
