import { type KeyboardEvent, useRef } from 'react'

export type SegmentOption<T extends string> = { value: T; label: string }

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/**
 * Pick one of a few views, such as a sort order. Works as a radio group:
 * one tab stop, and the arrow keys move and select, as screen readers expect.
 */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
}) {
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
    <div className="ui-segmented" role="radiogroup" aria-label={label} onKeyDown={onKeyDown}>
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
          className="ui-segmented__option"
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
