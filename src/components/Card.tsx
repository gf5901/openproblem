import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from './cx'

/**
 * Surfaces, by role:
 *   panel   – a section such as Funding (24px padding, section margin)
 *   box     – a plain card inside a page, such as "Done when"
 *   finding – one entry in a feed; fades in when it arrives
 * For a card that is a link, use <LinkCard>.
 */
type Variant = 'panel' | 'box' | 'finding'
const VARIANT: Record<Variant, string> = { panel: 'panel', box: 'criteria-box', finding: 'finding-card' }

type CardProps = HTMLAttributes<HTMLElement> & {
  variant?: Variant
  as?: 'div' | 'section' | 'article'
  children: ReactNode
}

export function Card({ variant = 'box', as: Tag = 'div', className, children, ...rest }: CardProps) {
  return (
    <Tag className={cx(VARIANT[variant], className)} {...rest}>
      {children}
    </Tag>
  )
}

/** A whole card that is one link, with a hover state (problem list). */
export function LinkCard({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="problem-card">
      {children}
    </a>
  )
}

/** A list of cards with even spacing. Wrap each card in <li>. */
export function CardList({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <ul className="problems" aria-label={label}>
      {children}
    </ul>
  )
}
