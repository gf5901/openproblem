import type { ReactNode } from 'react'

/** Error message box. Announced to screen readers when it appears. */
export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p className="error" role="alert">
      {children}
    </p>
  )
}

/**
 * A calm banner with a title: a warning (the duplicate-problem notice), news
 * that something is waiting (a solved proposal), success (solved), or a quiet
 * fact (closed).
 */
export function Notice({
  title,
  tone = 'warning',
  children,
}: {
  title: ReactNode
  tone?: 'warning' | 'info' | 'success' | 'neutral'
  children?: ReactNode
}) {
  return (
    <div className={tone === 'warning' ? 'similar' : `similar similar--${tone}`} role="status">
      <p className="similar-title">{title}</p>
      {children}
    </div>
  )
}

/** Shown when a list has nothing in it, or an action needs sign-in. */
export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="empty-state">{children}</div>
}

/** Loading text, announced politely. */
export function Loading({ children = 'Loading…' }: { children?: ReactNode }) {
  return (
    <p className="muted" role="status">
      {children}
    </p>
  )
}
