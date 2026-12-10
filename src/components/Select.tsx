import { type KeyboardEvent, type ReactNode, useId, useLayoutEffect, useRef, useState } from 'react'
import { cx } from './cx'
import { Check, Chevron } from './icons'
import { useDismiss, usePlacement } from './popover'

export type SelectOption<T extends string> = {
  value: T
  label: string
  /** A second line under the label, e.g. what picking this means. */
  description?: ReactNode
  /** Swatch colour, e.g. modelColor(m), so the choice matches charts. */
  color?: string
}

type SelectProps<T extends string> = {
  options: SelectOption<T>[]
  value: T
  onChange: (value: T) => void
  disabled?: boolean
  className?: string
  /** Set by <Field>, or pass aria-label when there is no visible label. */
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
}

const PAGE = 5

/**
 * Pick one value from a list, when options need more than plain text: a
 * colour swatch or a line of explanation. For plain text options a native
 * <select> is fine. Follows the WAI-ARIA select-only combobox: focus stays
 * on the button; arrows, Home/End and typing a letter move; Enter, Space or
 * Tab picks; Escape closes without changing anything.
 */
export function Select<T extends string>({
  options,
  value,
  onChange,
  disabled,
  className,
  id,
  ...aria
}: SelectProps<T>) {
  const autoId = useId()
  const baseId = id ?? autoId
  const listId = `${baseId}-list`
  const optionId = (i: number) => `${baseId}-opt-${i}`

  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const typed = useRef({ text: '', at: 0 })
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const selected = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  )
  const last = options.length - 1
  const place = usePlacement(open, trigger, list)
  useDismiss(open, () => setOpen(false), root)

  useLayoutEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const show = (i = selected) => {
    setActive(i)
    setOpen(true)
  }
  const pick = (i: number) => {
    setOpen(false)
    if (options[i].value !== value) onChange(options[i].value)
  }

  /** Typeahead: the next option starting with what was typed in the last half second. */
  const find = (key: string) => {
    const t = typed.current
    const now = Date.now()
    t.text = now - t.at > 500 ? key.toLowerCase() : t.text + key.toLowerCase()
    t.at = now
    const from = (open ? active : selected) + (t.text.length === 1 ? 1 : 0)
    for (let k = 0; k < options.length; k++) {
      const i = (from + k) % options.length
      if (options[i].label.toLowerCase().startsWith(t.text)) return i
    }
    return undefined
  }

  function onKeyDown(e: KeyboardEvent) {
    const char = e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') show()
      else if (e.key === 'Home') show(0)
      else if (e.key === 'End') show(last)
      else if (char) show(find(e.key) ?? selected)
      else return
      e.preventDefault()
      return
    }
    switch (e.key) {
      case 'ArrowDown':
        setActive(Math.min(active + 1, last))
        break
      case 'ArrowUp':
        if (e.altKey) pick(active)
        else setActive(Math.max(active - 1, 0))
        break
      case 'Home':
        setActive(0)
        break
      case 'End':
        setActive(last)
        break
      case 'PageDown':
        setActive(Math.min(active + PAGE, last))
        break
      case 'PageUp':
        setActive(Math.max(active - PAGE, 0))
        break
      case 'Enter':
      case ' ':
        pick(active)
        break
      case 'Escape':
        // Close the list, not a dialog the select sits in.
        e.stopPropagation()
        setOpen(false)
        break
      case 'Tab':
        pick(active)
        return // let focus move on
      default: {
        const i = char ? find(e.key) : undefined
        if (i === undefined) return
        setActive(i)
      }
    }
    e.preventDefault()
  }

  const current = options[selected]
  return (
    <div ref={root} className={cx('ui-select', className)}>
      <button
        ref={trigger}
        id={baseId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? optionId(active) : undefined}
        className="ui-select__trigger"
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        // Space activates a button on keyup; it was handled on keydown.
        onKeyUp={(e) => e.key === ' ' && e.preventDefault()}
        {...aria}
      >
        {current && <OptionLabel option={current} />}
        <Chevron className="ui-select__chevron" />
      </button>
      <ul
        ref={list}
        id={listId}
        role="listbox"
        aria-label={aria['aria-label']}
        tabIndex={-1}
        hidden={!open}
        className={cx('ui-popover', 'ui-select__list', place.up && 'ui-popover--up', place.end && 'ui-popover--end')}
        // Keep focus on the button while clicking an option.
        onMouseDown={(e) => e.preventDefault()}
      >
        {options.map((o, i) => (
          <li
            key={o.value}
            id={optionId(i)}
            role="option"
            aria-selected={i === selected}
            data-active={i === active || undefined}
            className="ui-select__option"
            onClick={() => pick(i)}
            onMouseMove={() => i !== active && setActive(i)}
          >
            <OptionLabel option={o} />
            {o.description && <span className="ui-select__description">{o.description}</span>}
            {i === selected && <Check className="ui-select__check" />}
          </li>
        ))}
      </ul>
    </div>
  )
}

function OptionLabel<T extends string>({ option }: { option: SelectOption<T> }) {
  return (
    <span className="ui-select__label">
      {option.color && <span className="ui-select__swatch" style={{ background: option.color }} aria-hidden="true" />}
      {option.label}
    </span>
  )
}
