import { useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { pageSizes, type Paging } from '../api/paging'
import { Button } from './ui/button'

/** Under every list that is split into pages: how many rows a page has, and the other pages. */
export function Pager({
  page,
  size,
  totalCount,
  onPaging,
}: Paging & { totalCount: number; onPaging: (paging: Paging) => void }) {
  const { t } = useTranslation()
  const id = useId()
  const bar = useRef<HTMLDivElement>(null)
  const total = Math.max(1, Math.ceil(totalCount / size))
  // A short list needs neither pages nor sizes.
  if (page === 1 && totalCount <= pageSizes[0]) return null
  const show = (next: number) => {
    onPaging({ page: next, size })
    // From the end of a long page, continue at the start of the next one.
    const list = bar.current?.closest('.portfolio-panel')
    if (list && list.getBoundingClientRect().top < 0) list.scrollIntoView()
  }
  return (
    <div className="pager" ref={bar}>
      <div className="field">
        <label htmlFor={id}>{t('pf.size')}</label>
        <select
          id={id}
          value={size}
          onChange={({ target }) =>
            onPaging({ page: 1, size: Number(target.value) })
          }
        >
          {pageSizes.map((choice) => (
            <option key={choice}>{choice}</option>
          ))}
        </select>
      </div>
      {page > total ? (
        <Button variant="secondary" onClick={() => show(1)}>
          {t('pf.first')}
        </Button>
      ) : (
        total > 1 && (
          <div className="pager-pages">
            <Button
              variant="secondary"
              disabled={page === 1}
              onClick={() => show(page - 1)}
            >
              {t('pf.previous')}
            </Button>
            <span>{t('pf.page', { page, total })}</span>
            <Button
              variant="secondary"
              disabled={page >= total}
              onClick={() => show(page + 1)}
            >
              {t('pf.next')}
            </Button>
          </div>
        )
      )}
    </div>
  )
}
