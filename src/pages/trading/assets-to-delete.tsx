import { useTranslation } from 'react-i18next'
import type { AssetUsage } from '../../api/asset-import'

export function AssetsToDelete({ rows }: { rows: AssetUsage[] }) {
  const { t } = useTranslation()
  return (
    <ul className="trade-list">
      {rows.map((row) => (
        <li key={row.id}>
          <strong>
            {row.symbol} · {row.name}
          </strong>
          {!!row.splits && <span>{t('ai.splits', { total: row.splits })}</span>}
        </li>
      ))}
    </ul>
  )
}
