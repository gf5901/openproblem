import type { CSSProperties, ReactNode } from 'react'
import { cx } from './cx'

type Space = 1 | 2 | 3 | 4 | 5 | 6 | 8 | 12
const gapStyle = (gap?: Space) => (gap ? ({ '--gap': `var(--space-${gap})` } as CSSProperties) : undefined)

/** Vertical stack with a spacing-token gap (default --space-4). */
export function Stack({ gap, children }: { gap?: Space; children: ReactNode }) {
  return (
    <div className="ui-stack" style={gapStyle(gap)}>
      {children}
    </div>
  )
}

/** Horizontal row that wraps on narrow screens (default gap --space-2). */
export function Row({
  gap,
  justify,
  top,
  nowrap,
  children,
}: {
  gap?: Space
  justify?: 'between' | 'end'
  /** Align to the top instead of centring, for rows where one side may wrap. */
  top?: boolean
  nowrap?: boolean
  children: ReactNode
}) {
  return (
    <div
      className={cx('ui-row', justify && `ui-row--${justify}`, top && 'ui-row--top', nowrap && 'ui-row--nowrap')}
      style={gapStyle(gap)}
    >
      {children}
    </div>
  )
}

/** Visible only to screen readers. */
export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className="ui-sr-only">{children}</span>
}
