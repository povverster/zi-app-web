import { useId, type KeyboardEvent, type ReactNode } from 'react'

export type Tab = { id: string; label: string; content: ReactNode }

/** Only the open tab is in the page, because tables measure their width when they appear. */
export function Tabs({
  label,
  tabs,
  open,
  onOpen,
  aside,
}: {
  label: string
  tabs: Tab[]
  /** The first tab opens when there is none with this ID. */
  open: string
  onOpen: (id: string) => void
  /** An option that belongs to all tabs. */
  aside?: ReactNode
}) {
  const base = useId()
  const shown = tabs.find((tab) => tab.id === open) ?? tabs[0]!

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const at = tabs.indexOf(shown)
    const last = tabs.length - 1
    const next = new Map([
      ['ArrowRight', at === last ? 0 : at + 1],
      ['ArrowLeft', at === 0 ? last : at - 1],
      ['Home', 0],
      ['End', last],
    ]).get(event.key)
    if (next === undefined) return
    event.preventDefault()
    onOpen(tabs[next]!.id)
    event.currentTarget.querySelectorAll('button')[next]!.focus()
  }
  // A single view needs a name, but no choice.
  if (tabs.length === 1)
    return (
      <>
        <h2>{shown.label}</h2>
        {aside}
        {shown.content}
      </>
    )
  return (
    <>
      <div className="tab-bar">
        <div
          className="switch"
          role="tablist"
          aria-label={label}
          onKeyDown={move}
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={base + tab.id}
              aria-selected={tab === shown}
              aria-controls={tab === shown ? base : undefined}
              // The arrow keys move between the tabs.
              tabIndex={tab === shown ? 0 : -1}
              onClick={() => onOpen(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {aside}
      </div>
      <div
        key={shown.id}
        role="tabpanel"
        id={base}
        aria-labelledby={base + shown.id}
        tabIndex={0}
      >
        {shown.content}
      </div>
    </>
  )
}
