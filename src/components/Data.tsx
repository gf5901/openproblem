import type { CSSProperties, ReactNode } from 'react'
import { cx } from './cx'
import { shortUrl } from './format'
import { VisuallyHidden } from './Layout'

const percent = (value: number, max: number) => (max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0)

/** Thin progress track (problem list cards). */
export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = percent(value, max)
  return (
    <div
      className="progress-track"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
    >
      <div className="progress-fill" style={{ width: `${pct}%` }} />
    </div>
  )
}

export type Segment = { key: string; label: string; value: number; color: string }

/**
 * Progress toward max, split into coloured segments (funding by model).
 * Segments carry only colour, so always pair this with a <Legend>.
 */
export function SegmentedBar({ segments, max, label }: { segments: Segment[]; max: number; label: string }) {
  const pct = percent(
    segments.reduce((s, x) => s + x.value, 0),
    max,
  )
  return (
    <div
      className="funding-bar-track"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
    >
      <div className="funding-bar-fill" style={{ width: `${pct}%` }}>
        {segments
          .filter((s) => s.value > 0)
          .map((s) => (
            <div
              key={s.key}
              className="funding-bar-segment"
              title={s.label}
              style={{ flex: s.value, background: s.color } as CSSProperties}
            />
          ))}
      </div>
    </div>
  )
}

export type LegendItem = { key: string; label: string; color: string; value?: ReactNode }

/** Colour dot, label and optional value for each item. */
export function Legend({ items, label }: { items: LegendItem[]; label?: string }) {
  return (
    <ul className="funding-legend" aria-label={label}>
      {items.map((i) => (
        <li key={i.key} className="funding-legend-item">
          <span className="funding-dot" style={{ background: i.color }} aria-hidden="true" />
          {i.label}
          {i.value !== undefined && <> {i.value}</>}
        </li>
      ))}
    </ul>
  )
}

export type BreakdownRow = { key: string; label: ReactNode; value: ReactNode }

/** Labelled amounts, one per line, for example a total split by status. */
export function Breakdown({ rows, label }: { rows: BreakdownRow[]; label?: string }) {
  return (
    <dl className="funding-breakdown" aria-label={label}>
      {rows.map((r) => (
        <div key={r.key} className="funding-breakdown-row">
          <dt>{r.label}</dt>
          <dd>{r.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * Headline figure with a label beside it. Bump `pulse` (a counter) when the
 * value changes live, for example on a Realtime pledge, to flash it briefly.
 * Leave it at 0 for the first load so nothing flashes then. While the figure
 * loads, pass a <Skeleton> as the value (and the label) instead of a zero.
 */
export function Stat({ value, label, pulse = 0 }: { value: ReactNode; label?: ReactNode; pulse?: number }) {
  return (
    <div className="funding-headline">
      <span key={pulse} className={cx('funding-amount', pulse > 0 && 'funding-amount--pulse')}>
        {value}
      </span>
      {label && <span className="funding-sub">{label}</span>}
    </div>
  )
}

export type ChecklistItem = { key: string; text: ReactNode; met?: boolean; detail?: ReactNode }

/**
 * Completion criteria. Plain strings render as an unchecked list; items with
 * `met` show a filled mark when true, and `detail` sits under the text
 * (the evidence for a criterion, or why it isn't met yet).
 */
export function Checklist({ items, label }: { items: (string | ChecklistItem)[]; label?: string }) {
  return (
    <ul className="criteria" aria-label={label}>
      {items.map((item, i) => {
        if (typeof item === 'string') return <li key={i}>{item}</li>
        return (
          <li key={item.key} className={cx(item.met && 'criteria-met')}>
            {item.met !== undefined && <VisuallyHidden>{item.met ? 'Met: ' : 'Not met yet: '}</VisuallyHidden>}
            {item.text}
            {item.detail && <div className="criteria-detail">{item.detail}</div>}
          </li>
        )
      })}
    </ul>
  )
}

/** Source citations as chips. Only http(s) URLs become links. */
export function Sources({ sources }: { sources: string[] }) {
  if (sources.length === 0) return null
  return (
    <ul className="finding-sources" aria-label="Sources">
      {sources.map((s) => (
        <li key={s}>
          {/^https?:\/\//i.test(s) ? (
            <a className="finding-source-chip" href={s} target="_blank" rel="noopener noreferrer" title={s}>
              {shortUrl(s)}
            </a>
          ) : (
            <span className="finding-source-chip" title={s}>
              {s}
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}
