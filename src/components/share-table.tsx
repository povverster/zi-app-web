import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from './ui/button'

export type ShareRow = {
  key: string
  title: ReactNode
  name?: string
  /** The part of the whole in percent. Null while it is unknown. */
  share: string | null
  cells: ReactNode[]
}

const shown = 10

/** Parts of a whole with a bar for each one. The longest bar fills its column. */
export function ShareTable({
  label,
  columns,
  rows,
  total,
}: {
  label: string
  /** The first column, the name if there is one, the share, and the cells. */
  columns: { title: string; name?: string; share: string; cells: string[] }
  rows: ShareRow[]
  total?: ReactNode
}) {
  const { t, i18n } = useTranslation()
  const [all, setAll] = useState(false)
  const percent = new Intl.NumberFormat(i18n.resolvedLanguage, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  const longest = Math.max(...rows.map((row) => Number(row.share ?? 0)))
  // One or two hidden rows are not worth a button.
  const short = rows.length > shown + 2
  return (
    <>
      {/* Only very large amounts on a small phone move sideways. */}
      <div
        className="share-scroll"
        tabIndex={0}
        role="region"
        aria-label={label}
      >
        <table
          className={'share-table' + (columns.name ? ' share-assets' : '')}
          aria-label={label}
        >
          <thead>
            <tr>
              <th scope="col">{columns.title}</th>
              {columns.name && (
                <th scope="col" className="share-name">
                  {columns.name}
                </th>
              )}
              <td className="share-bar" />
              <th scope="col">{columns.share}</th>
              {columns.cells.map((cell) => (
                <th scope="col" key={cell}>
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(short && !all ? rows.slice(0, shown) : rows).map((row) => (
              <tr
                key={row.key}
                style={{
                  // Also the smallest known share has a visible bar.
                  ['--bar' as string]:
                    row.share !== null && longest > 0
                      ? `max(2px, ${(100 * Number(row.share)) / longest}%)`
                      : 0,
                }}
              >
                <th scope="row">{row.title}</th>
                {columns.name && <td className="share-name">{row.name}</td>}
                <td className="share-bar" />
                <td>
                  {row.share === null
                    ? '—'
                    : percent.format(Number(row.share)) + '%'}
                </td>
                {row.cells.map((cell, i) => (
                  <td key={columns.cells[i]}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
          {total}
        </table>
      </div>
      {short && (
        <Button variant="secondary" onClick={() => setAll(!all)}>
          {all ? t('vl.fewer') : t('vl.showAll', { total: rows.length })}
        </Button>
      )}
    </>
  )
}
