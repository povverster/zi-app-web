import { useTranslation } from 'react-i18next'

const shown = 6

/** Names in one line. A long list ends with the number of the others. */
export function useNames() {
  const { t } = useTranslation()
  return (names: string[]) =>
    names.length > shown + 1
      ? t('vl.more', {
          list: names.slice(0, shown).join(', '),
          total: names.length - shown,
        })
      : names.join(', ')
}
