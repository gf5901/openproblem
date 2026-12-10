import { type KeyboardEvent, useRef } from 'react'

export type SegmentOption<T extends string> = {
  value: T
  label: string
  /** How many items the option holds, shown after the label (chips only). */
  count?: number
}

type ChoiceProps<T extends string> = {
  label: string
  options: SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
}

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/** One choice from a few, as a radio group: one tab stop, and the arrow keys move and select, as screen readers expect. */
function Choice<T extends string>({ label, options, value, onChange, block }: ChoiceProps<T> & { block: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const current = options.findIndex((o) => o.value === value)

  function onKeyDown(e: KeyboardEvent) {
    const step = STEP[e.key]
    if (!step) return
    e.preventDefault()
    const i = (current + step + options.length) % options.length
    onChange(options[i].value)
    refs.current[i]?.focus()
  }

  return (
    <div className={block} role="radiogroup" aria-label={label} onKeyDown={onKeyDown}>
      {options.map((o, i) => (
        <button
          key={o.value}
          ref={(el) => {
            refs.current[i] = el
          }}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          tabIndex={o.value === value ? 0 : -1}
          className={`${block}__option`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
          {o.count !== undefined && <span className={`${block}__count`}>{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

/** Pick one of a few views, such as a sort order: a compact bar that stays on one line. */
export function SegmentedControl<T extends string>(props: ChoiceProps<T>) {
  return <Choice {...props} block="ui-segmented" />
}

/**
 * Pick one of several filters, such as a topic: separate chips that wrap onto
 * more lines, each with an optional count. Same keys as SegmentedControl.
 */
export function ChipGroup<T extends string>(props: ChoiceProps<T>) {
  return <Choice {...props} block="ui-chips" />
}
