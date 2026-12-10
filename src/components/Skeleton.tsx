import type { CSSProperties, ReactNode } from 'react'
import { cx } from './cx'

type Shape = 'text' | 'pill' | 'block'

/**
 * A grey shape standing in for content that is still loading. Put it where
 * the text or control will be, inside the same element, so the line keeps its
 * height and nothing moves when the content arrives:
 *   <h1>{title ?? <Skeleton width="70%" />}</h1>
 *
 *   text  – a line of text, sized from the font around it (the default)
 *   pill  – a badge or button; give it a height
 *   block – an input or other box; give it a height
 *
 * Hidden from screen readers: say what is loading with <Loading quiet>.
 */
export function Skeleton({
  shape = 'text',
  width,
  height,
  className,
}: {
  shape?: Shape
  /**
   * Any CSS width; a number is pixels. Text lines default to the full width.
   * Use % where the parent has a width of its own. Where the parent shrinks to
   * fit its content (an inline label, a flex or start-aligned grid item) a %
   * has nothing to measure, so give a short length in em instead.
   */
  width?: number | string
  height?: number | string
  className?: string
}) {
  return (
    <span
      className={cx('skeleton', shape !== 'text' && `skeleton--${shape}`, className)}
      style={{ width, height } as CSSProperties}
      aria-hidden="true"
    />
  )
}

const LAST_LINE = ['72%', '58%', '84%', '46%']

/** Several lines of placeholder text; the last one is shorter, like a paragraph. */
export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? LAST_LINE[lines % LAST_LINE.length] : '100%'} />
      ))}
    </>
  )
}

/**
 * The shape of a <LinkCard> while its content loads: not a link, no hover.
 * Fill it with the card's own layout, with <Skeleton>s in place of the text.
 */
export function SkeletonCard({ children }: { children: ReactNode }) {
  return (
    <div className="problem-card problem-card--skeleton" aria-hidden="true">
      {children}
    </div>
  )
}
