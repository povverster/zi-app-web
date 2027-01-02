import { useTranslation } from 'react-i18next'
import type { AssetUsage } from '../../api/asset-import'
import { AssetRows } from '../../components/asset-rows'

export function AssetsToDelete({ rows }: { rows: AssetUsage[] }) {
  const { t } = useTranslation()
  return (
    <AssetRows
      rows={rows}
      note={(row) => !!row.splits && t('ai.splits', { total: row.splits })}
    />
  )
}
