import type { ReactNode } from 'react'

/**
 * The page's one <h1>. With `aside` (status badge, actions) the title and
 * aside share a row, as on a problem page; without it, it is a hero.
 */
export function PageHeader({
  eyebrow,
  title,
  lede,
  aside,
}: {
  eyebrow?: ReactNode
  title: ReactNode
  lede?: ReactNode
  aside?: ReactNode
}) {
  if (aside)
    return (
      <header className="detail-header">
        <div className="detail-title-row">
          <h1>{title}</h1>
          {aside}
        </div>
        {lede && <p className="detail-description">{lede}</p>}
      </header>
    )
  return (
    <header className="hero">
      {eyebrow && <span className="hero-eyebrow">{eyebrow}</span>}
      <h1>{title}</h1>
      {lede && <p>{lede}</p>}
    </header>
  )
}

/** Section heading with an optional count or action on the right. */
export function SectionHeader({ title, aside, id }: { title: ReactNode; aside?: ReactNode; id?: string }) {
  return (
    <div className="findings-header">
      <h2 id={id}>{title}</h2>
      {aside && <span className="findings-count">{aside}</span>}
    </div>
  )
}

/** Small uppercase label at the top of a panel. */
export function Eyebrow({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2 className="panel-eyebrow" id={id}>
      {children}
    </h2>
  )
}

/** Mono, tabular metadata line: "$400 of $500 · 6 backers". */
export function Meta({ children }: { children: ReactNode }) {
  return <div className="problem-meta">{children}</div>
}

/** User-written text: keeps line breaks and caps the line length. */
export function Prose({ children }: { children: ReactNode }) {
  return <p className="finding-body">{children}</p>
}
