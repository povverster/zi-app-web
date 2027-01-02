import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, type To } from 'react-router'

/** The way back, above the title of every page that is inside another one. */
export function BackLink({ to, children }: { to: To; children: ReactNode }) {
  return (
    <Link className="portfolio-back" to={to}>
      <ArrowLeft size={16} aria-hidden="true" />
      {children}
    </Link>
  )
}
